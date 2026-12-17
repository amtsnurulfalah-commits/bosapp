import { withPlatformTx } from "@/lib/db/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";
import {
  calculateBilling,
  TOPUP_MAX_IDR,
  TOPUP_MIN_IDR,
  validateUniqueBalanceUsage,
} from "./calc";
import { buildInvoicePdfBuffer } from "@/lib/invoices/pdf";
import { buildInvoicePdfPath, uploadToStorage } from "@/lib/storage";
import {
  buildInvoicePackageEmail,
  buildInvoiceQuotaAddonEmail,
  buildInvoiceTopupEmail,
} from "@/lib/email/templates/invoices";
import { sendLoggedEmail } from "@/lib/email/send";

export interface CreatedSubmissionResult {
  submissionId: string;
  invoiceNumber: string;
  totalDueIdr: number;
  uniqueCodeIdr: number;
  isFullyCoveredByBalance: boolean;
}

export interface CreatePackageSubmissionInput {
  planId: string;
  useBalance: boolean;
  requestedUniqueBalanceIdr?: number;
  paymentMethod?: "transfer" | "qris" | null;
  bankAccountId?: string | null;
}

export interface CreateTopupSubmissionInput {
  amountIdr: number;
  paymentMethod: "transfer" | "qris";
  bankAccountId?: string | null;
}

export interface CreateQuotaAddonSubmissionInput {
  singleQty: number;
  packageQty: number;
  useBalance: boolean;
  requestedUniqueBalanceIdr?: number;
  paymentMethod?: "transfer" | "qris" | null;
  bankAccountId?: string | null;
}

function parseInvoiceMeta(invoiceNumber: string): { year: number; seq: number } {
  const parts = invoiceNumber.split("-");
  const year = Number(parts[parts.length - 2]) || new Date().getFullYear();
  const seq = Number(parts[parts.length - 1]) || 1;
  return { year, seq };
}

export async function createPackageSubmission(
  userId: string,
  userEmail: string,
  schoolId: string,
  input: CreatePackageSubmissionInput
): Promise<ActionResult<CreatedSubmissionResult>> {
  try {
    const out = await withPlatformTx(async (tx) => {
      const { rows: planRows } = await tx.query<{
        id: string;
        name: string;
        price_idr: string;
        is_trial: boolean;
        archived_at: Date | null;
        renewal_discount_percent: string;
      }>(
        ["plans"],
        `select id, name, price_idr, is_trial, archived_at, renewal_discount_percent
         from plans where id = $1 limit 1`,
        [input.planId]
      );
      const plan = planRows[0];
      if (!plan || plan.is_trial || plan.archived_at !== null) {
        throw new Error("Paket berbayar tidak ditemukan atau sudah diarsipkan.");
      }

      const { rows: schoolRows } = await tx.query<{
        name: string;
        timezone: string;
        active_subscription_id: string | null;
      }>(
        ["schools"],
        `select name, timezone, active_subscription_id from schools where id = $1 limit 1`,
        [schoolId]
      );
      const school = schoolRows[0];
      if (!school) throw new Error("Sekolah tidak ditemukan.");

      // Cek apakah perpanjangan dari langganan berbayar sebelumnya
      let renewalOfSubId: string | null = null;
      if (school.active_subscription_id) {
        const { rows: subRows } = await tx.query<{ id: string; source: string }>(
          ["subscriptions"],
          `select id, source from subscriptions where id = $1 limit 1`,
          [school.active_subscription_id]
        );
        if (subRows[0] && subRows[0].source !== "trial") {
          renewalOfSubId = subRows[0].id;
        }
      }

      const { rows: setRows } = await tx.query<{
        fee_fixed_idr: string;
        fee_percent: string;
      }>(["platform_settings"], `select fee_fixed_idr, fee_percent from platform_settings where id = 1`);
      const feeConfig = {
        feeFixedIdr: Number(setRows[0]?.fee_fixed_idr ?? 2500),
        feePercent: Number(setRows[0]?.fee_percent ?? 1.5),
      };

      // Kunci saldo tenant
      const { rows: balRows } = await tx.query<{
        topup_balance_idr: string;
        unique_code_balance_idr: string;
      }>(
        ["school_balances"],
        `select topup_balance_idr, unique_code_balance_idr
         from school_balances where school_id = $1 for update`,
        [schoolId]
      );
      const availTopup = Number(balRows[0]?.topup_balance_idr ?? 0);
      const availUnique = Number(balRows[0]?.unique_code_balance_idr ?? 0);

      if (input.useBalance && (input.requestedUniqueBalanceIdr ?? 0) > 0) {
        const check = validateUniqueBalanceUsage(
          input.requestedUniqueBalanceIdr ?? 0,
          availUnique
        );
        if (!check.valid) throw new Error(check.message);
      }

      // Hitung awal tanpa kode unik untuk mengetahui apakah saldo menutup 100%
      const preCalc = calculateBilling({
        kind: "package",
        basePriceIdr: Number(plan.price_idr),
        renewalDiscountPercent: renewalOfSubId ? Number(plan.renewal_discount_percent) : 0,
        availableTopupBalanceIdr: availTopup,
        availableUniqueBalanceIdr: availUnique,
        useBalance: input.useBalance,
        requestedUniqueBalanceIdr: input.requestedUniqueBalanceIdr ?? 0,
        feeConfig,
        uniqueCodeIdr: 0,
      });

      if (!preCalc.isFullyCoveredByBalance && !input.paymentMethod) {
        throw new Error("Pilih metode pembayaran (Transfer Bank atau QRIS).");
      }

      let uniqueCode = 0;
      if (!preCalc.isFullyCoveredByBalance) {
        const { rows: codeRows } = await tx.query<{ code: number }>(
          ["payment_submissions"],
          `select bos_generate_unique_code($1::uuid) as code`,
          [schoolId]
        );
        uniqueCode = codeRows[0].code;
      }

      const calc = calculateBilling({
        kind: "package",
        basePriceIdr: Number(plan.price_idr),
        renewalDiscountPercent: renewalOfSubId ? Number(plan.renewal_discount_percent) : 0,
        availableTopupBalanceIdr: availTopup,
        availableUniqueBalanceIdr: availUnique,
        useBalance: input.useBalance,
        requestedUniqueBalanceIdr: input.requestedUniqueBalanceIdr ?? 0,
        paymentMethod: preCalc.isFullyCoveredByBalance ? null : input.paymentMethod,
        feeConfig,
        uniqueCodeIdr: uniqueCode,
      });

      const { rows: invRows } = await tx.query<{ inv: string }>(
        ["invoice_sequences"],
        `select bos_next_invoice_number($1::uuid, 'INV') as inv`,
        [schoolId]
      );
      const invoiceNumber = invRows[0].inv;
      const { year: invoiceYear, seq: invoiceSeq } = parseInvoiceMeta(invoiceNumber);
      const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const { rows: inserted } = await tx.query<{ id: string }>(
        ["payment_submissions"],
        `insert into payment_submissions (
           school_id, kind, status, plan_id, renewal_of_subscription_id,
           base_price_idr, discount_amount_idr, saldo_topup_used_idr, saldo_unique_used_idr,
           fee_amount_idr, unique_code_idr, total_due_idr,
           payment_method, bank_account_id,
           invoice_number, invoice_year, invoice_seq, valid_until, created_by
         )
         values (
           $1, 'package', 'pending_verification', $2, $3,
           $4, $5, $6, $7,
           $8, $9, $10,
           $11, $12,
           $13, $14, $15, $16, $17
         )
         returning id`,
        [
          schoolId,
          plan.id,
          renewalOfSubId,
          calc.basePriceIdr,
          calc.discountAmountIdr,
          calc.saldoTopupUsedIdr,
          calc.saldoUniqueUsedIdr,
          calc.feeAmountIdr,
          calc.uniqueCodeIdr,
          calc.totalDueIdr,
          calc.isFullyCoveredByBalance ? null : input.paymentMethod ?? null,
          calc.isFullyCoveredByBalance || input.paymentMethod !== "transfer"
            ? null
            : input.bankAccountId ?? null,
          invoiceNumber,
          invoiceYear,
          invoiceSeq,
          validUntil.toISOString(),
          userId,
        ]
      );
      const submissionId = inserted[0].id;

      // Tahan saldo terpakai saat pengajuan dibuat [F33]
      if (calc.saldoTopupUsedIdr > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances set topup_balance_idr = topup_balance_idr - $1 where school_id = $2`,
          [calc.saldoTopupUsedIdr, schoolId]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'topup', 'out', $2, 'submission_hold', $3, $4)`,
          [schoolId, calc.saldoTopupUsedIdr, submissionId, `Penahanan saldo untuk ${invoiceNumber}`]
        );
      }

      if (calc.saldoUniqueUsedIdr > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances set unique_code_balance_idr = unique_code_balance_idr - $1 where school_id = $2`,
          [calc.saldoUniqueUsedIdr, schoolId]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'unique_code', 'out', $2, 'submission_hold', $3, $4)`,
          [schoolId, calc.saldoUniqueUsedIdr, submissionId, `Penahanan saldo kode unik untuk ${invoiceNumber}`]
        );
      }

      return {
        submissionId,
        invoiceNumber,
        schoolName: school.name,
        timezone: school.timezone,
        itemDescription: plan.name,
        validUntil,
        calc,
        paymentMethod: calc.isFullyCoveredByBalance ? null : input.paymentMethod ?? null,
      };
    });

    // Simpan Invoice PDF ke Storage & kirim email invoice (best-effort, selalu tercatat)
    const pdfBuf = buildInvoicePdfBuffer({
      invoiceNumber: out.invoiceNumber,
      kind: "package",
      schoolName: out.schoolName,
      itemDescription: out.itemDescription,
      basePriceIdr: out.calc.basePriceIdr,
      discountAmountIdr: out.calc.discountAmountIdr,
      saldoTopupUsedIdr: out.calc.saldoTopupUsedIdr,
      saldoUniqueUsedIdr: out.calc.saldoUniqueUsedIdr,
      feeAmountIdr: out.calc.feeAmountIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      totalDueIdr: out.calc.totalDueIdr,
      paymentMethod: out.paymentMethod,
      validUntil: out.validUntil,
      timezone: out.timezone,
      statusLabel: "Menunggu Verifikasi",
    });

    const pdfPath = buildInvoicePdfPath(schoolId, out.invoiceNumber);
    await uploadToStorage(pdfPath, pdfBuf, "application/pdf").catch(() => undefined);

    const mail = buildInvoicePackageEmail({
      invoiceNumber: out.invoiceNumber,
      schoolName: out.schoolName,
      itemDescription: out.itemDescription,
      basePriceIdr: out.calc.basePriceIdr,
      discountAmountIdr: out.calc.discountAmountIdr,
      saldoTopupUsedIdr: out.calc.saldoTopupUsedIdr,
      saldoUniqueUsedIdr: out.calc.saldoUniqueUsedIdr,
      feeAmountIdr: out.calc.feeAmountIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      totalDueIdr: out.calc.totalDueIdr,
      paymentMethod: out.paymentMethod,
      validUntil: out.validUntil,
      timezone: out.timezone,
    });

    await sendLoggedEmail({
      schoolId,
      kind: "invoice_package",
      recipients: [userEmail],
      subject: mail.subject,
      html: mail.html,
      submissionId: out.submissionId,
      attachments: [
        {
          filename: `${out.invoiceNumber}.pdf`,
          contentType: "application/pdf",
          content: pdfBuf,
        },
      ],
    });

    return okResult({
      submissionId: out.submissionId,
      invoiceNumber: out.invoiceNumber,
      totalDueIdr: out.calc.totalDueIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      isFullyCoveredByBalance: out.calc.isFullyCoveredByBalance,
    });
  } catch (err) {
    const e = err as { code?: string; constraint?: string; message?: string };
    if (e.code === "23505" && e.constraint === "payment_active_kind_uk") {
      return errResult(
        "CONFLICT",
        "Masih ada pengajuan paket yang menunggu verifikasi. Batalkan terlebih dahulu sebelum membuat pengajuan baru."
      );
    }
    return errResult("VALIDATION", e.message || "Gagal membuat pengajuan paket.");
  }
}

export async function createTopupSubmission(
  userId: string,
  userEmail: string,
  schoolId: string,
  input: CreateTopupSubmissionInput
): Promise<ActionResult<CreatedSubmissionResult>> {
  const amount = Math.floor(input.amountIdr);
  if (amount < TOPUP_MIN_IDR || amount > TOPUP_MAX_IDR) {
    return errResult(
      "VALIDATION",
      `Nominal topup harus antara Rp${TOPUP_MIN_IDR.toLocaleString("id-ID")} dan Rp${TOPUP_MAX_IDR.toLocaleString("id-ID")}.`
    );
  }

  try {
    const out = await withPlatformTx(async (tx) => {
      const { rows: schoolRows } = await tx.query<{ name: string; timezone: string }>(
        ["schools"],
        `select name, timezone from schools where id = $1 limit 1`,
        [schoolId]
      );
      const school = schoolRows[0];
      if (!school) throw new Error("Sekolah tidak ditemukan.");

      const { rows: setRows } = await tx.query<{ fee_fixed_idr: string; fee_percent: string }>(
        ["platform_settings"],
        `select fee_fixed_idr, fee_percent from platform_settings where id = 1`
      );
      const feeConfig = {
        feeFixedIdr: Number(setRows[0]?.fee_fixed_idr ?? 2500),
        feePercent: Number(setRows[0]?.fee_percent ?? 1.5),
      };

      const { rows: codeRows } = await tx.query<{ code: number }>(
        ["payment_submissions"],
        `select bos_generate_unique_code($1::uuid) as code`,
        [schoolId]
      );
      const uniqueCode = codeRows[0].code;

      const calc = calculateBilling({
        kind: "topup",
        basePriceIdr: amount,
        paymentMethod: input.paymentMethod,
        feeConfig,
        uniqueCodeIdr: uniqueCode,
      });

      const { rows: invRows } = await tx.query<{ inv: string }>(
        ["invoice_sequences"],
        `select bos_next_invoice_number($1::uuid, 'TOP') as inv`,
        [schoolId]
      );
      const invoiceNumber = invRows[0].inv;
      const { year: invoiceYear, seq: invoiceSeq } = parseInvoiceMeta(invoiceNumber);
      const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const { rows: inserted } = await tx.query<{ id: string }>(
        ["payment_submissions"],
        `insert into payment_submissions (
           school_id, kind, status, topup_amount_idr,
           base_price_idr, discount_amount_idr, saldo_topup_used_idr, saldo_unique_used_idr,
           fee_amount_idr, unique_code_idr, total_due_idr,
           payment_method, bank_account_id,
           invoice_number, invoice_year, invoice_seq, valid_until, created_by
         )
         values (
           $1, 'topup', 'pending_verification', $2,
           $2, 0, 0, 0,
           $3, $4, $5,
           $6, $7,
           $8, $9, $10, $11, $12
         )
         returning id`,
        [
          schoolId,
          amount,
          calc.feeAmountIdr,
          calc.uniqueCodeIdr,
          calc.totalDueIdr,
          input.paymentMethod,
          input.paymentMethod === "transfer" ? input.bankAccountId ?? null : null,
          invoiceNumber,
          invoiceYear,
          invoiceSeq,
          validUntil.toISOString(),
          userId,
        ]
      );

      return {
        submissionId: inserted[0].id,
        invoiceNumber,
        schoolName: school.name,
        timezone: school.timezone,
        validUntil,
        calc,
      };
    });

    const pdfBuf = buildInvoicePdfBuffer({
      invoiceNumber: out.invoiceNumber,
      kind: "topup",
      schoolName: out.schoolName,
      itemDescription: `Topup Saldo Rp${amount.toLocaleString("id-ID")}`,
      basePriceIdr: out.calc.basePriceIdr,
      discountAmountIdr: 0,
      saldoTopupUsedIdr: 0,
      saldoUniqueUsedIdr: 0,
      feeAmountIdr: out.calc.feeAmountIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      totalDueIdr: out.calc.totalDueIdr,
      paymentMethod: input.paymentMethod,
      validUntil: out.validUntil,
      timezone: out.timezone,
      statusLabel: "Menunggu Verifikasi",
    });

    const pdfPath = buildInvoicePdfPath(schoolId, out.invoiceNumber);
    await uploadToStorage(pdfPath, pdfBuf, "application/pdf").catch(() => undefined);

    const mail = buildInvoiceTopupEmail({
      invoiceNumber: out.invoiceNumber,
      schoolName: out.schoolName,
      itemDescription: `Topup Saldo Rp${amount.toLocaleString("id-ID")}`,
      basePriceIdr: out.calc.basePriceIdr,
      discountAmountIdr: 0,
      saldoTopupUsedIdr: 0,
      saldoUniqueUsedIdr: 0,
      feeAmountIdr: out.calc.feeAmountIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      totalDueIdr: out.calc.totalDueIdr,
      paymentMethod: input.paymentMethod,
      validUntil: out.validUntil,
      timezone: out.timezone,
    });

    await sendLoggedEmail({
      schoolId,
      kind: "invoice_topup",
      recipients: [userEmail],
      subject: mail.subject,
      html: mail.html,
      submissionId: out.submissionId,
      attachments: [
        {
          filename: `${out.invoiceNumber}.pdf`,
          contentType: "application/pdf",
          content: pdfBuf,
        },
      ],
    });

    return okResult({
      submissionId: out.submissionId,
      invoiceNumber: out.invoiceNumber,
      totalDueIdr: out.calc.totalDueIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      isFullyCoveredByBalance: false,
    });
  } catch (err) {
    const e = err as { code?: string; constraint?: string; message?: string };
    if (e.code === "23505" && e.constraint === "payment_active_kind_uk") {
      return errResult(
        "CONFLICT",
        "Masih ada pengajuan topup yang menunggu verifikasi. Batalkan terlebih dahulu sebelum mengajukan ulang."
      );
    }
    return errResult("VALIDATION", e.message || "Gagal membuat pengajuan topup.");
  }
}

export async function createQuotaAddonSubmission(
  userId: string,
  userEmail: string,
  schoolId: string,
  input: CreateQuotaAddonSubmissionInput
): Promise<ActionResult<CreatedSubmissionResult>> {
  const singleQty = Math.max(0, Math.floor(input.singleQty));
  const packageQty = Math.max(0, Math.floor(input.packageQty));
  if (singleQty + packageQty < 5) {
    return errResult(
      "VALIDATION",
      "Minimal pembelian add-on kuota adalah total gabungan 5 kirim."
    );
  }

  try {
    const out = await withPlatformTx(async (tx) => {
      const { rows: schoolRows } = await tx.query<{ name: string; timezone: string }>(
        ["schools"],
        `select name, timezone from schools where id = $1 limit 1`,
        [schoolId]
      );
      const school = schoolRows[0];
      if (!school) throw new Error("Sekolah tidak ditemukan.");

      const { rows: setRows } = await tx.query<{
        fee_fixed_idr: string;
        fee_percent: string;
        addon_price_single_idr: string;
        addon_price_package_idr: string;
      }>(
        ["platform_settings"],
        `select fee_fixed_idr, fee_percent, addon_price_single_idr, addon_price_package_idr
         from platform_settings where id = 1`
      );
      const feeConfig = {
        feeFixedIdr: Number(setRows[0]?.fee_fixed_idr ?? 2500),
        feePercent: Number(setRows[0]?.fee_percent ?? 1.5),
      };
      const priceSingle = Number(setRows[0]?.addon_price_single_idr ?? 1000);
      const pricePackage = Number(setRows[0]?.addon_price_package_idr ?? 1500);
      const subtotal = singleQty * priceSingle + packageQty * pricePackage;

      if (subtotal > 2_000_000) {
        throw new Error("Subtotal pembelian add-on kuota maksimal Rp2.000.000 per pengajuan.");
      }

      const { rows: balRows } = await tx.query<{
        topup_balance_idr: string;
        unique_code_balance_idr: string;
      }>(
        ["school_balances"],
        `select topup_balance_idr, unique_code_balance_idr
         from school_balances where school_id = $1 for update`,
        [schoolId]
      );
      const availTopup = Number(balRows[0]?.topup_balance_idr ?? 0);
      const availUnique = Number(balRows[0]?.unique_code_balance_idr ?? 0);

      if (input.useBalance && (input.requestedUniqueBalanceIdr ?? 0) > 0) {
        const check = validateUniqueBalanceUsage(
          input.requestedUniqueBalanceIdr ?? 0,
          availUnique
        );
        if (!check.valid) throw new Error(check.message);
      }

      const preCalc = calculateBilling({
        kind: "quota_addon",
        basePriceIdr: subtotal,
        availableTopupBalanceIdr: availTopup,
        availableUniqueBalanceIdr: availUnique,
        useBalance: input.useBalance,
        requestedUniqueBalanceIdr: input.requestedUniqueBalanceIdr ?? 0,
        feeConfig,
        uniqueCodeIdr: 0,
      });

      if (!preCalc.isFullyCoveredByBalance && !input.paymentMethod) {
        throw new Error("Pilih metode pembayaran (Transfer Bank atau QRIS).");
      }

      let uniqueCode = 0;
      if (!preCalc.isFullyCoveredByBalance) {
        const { rows: codeRows } = await tx.query<{ code: number }>(
          ["payment_submissions"],
          `select bos_generate_unique_code($1::uuid) as code`,
          [schoolId]
        );
        uniqueCode = codeRows[0].code;
      }

      const calc = calculateBilling({
        kind: "quota_addon",
        basePriceIdr: subtotal,
        availableTopupBalanceIdr: availTopup,
        availableUniqueBalanceIdr: availUnique,
        useBalance: input.useBalance,
        requestedUniqueBalanceIdr: input.requestedUniqueBalanceIdr ?? 0,
        paymentMethod: preCalc.isFullyCoveredByBalance ? null : input.paymentMethod,
        feeConfig,
        uniqueCodeIdr: uniqueCode,
      });

      const { rows: invRows } = await tx.query<{ inv: string }>(
        ["invoice_sequences"],
        `select bos_next_invoice_number($1::uuid, 'KUO') as inv`,
        [schoolId]
      );
      const invoiceNumber = invRows[0].inv;
      const { year: invoiceYear, seq: invoiceSeq } = parseInvoiceMeta(invoiceNumber);
      const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const { rows: inserted } = await tx.query<{ id: string }>(
        ["payment_submissions"],
        `insert into payment_submissions (
           school_id, kind, status,
           addon_single_qty, addon_package_qty, addon_price_single_idr, addon_price_package_idr,
           base_price_idr, discount_amount_idr, saldo_topup_used_idr, saldo_unique_used_idr,
           fee_amount_idr, unique_code_idr, total_due_idr,
           payment_method, bank_account_id,
           invoice_number, invoice_year, invoice_seq, valid_until, created_by
         )
         values (
           $1, 'quota_addon', 'pending_verification',
           $2, $3, $4, $5,
           $6, 0, $7, $8,
           $9, $10, $11,
           $12, $13,
           $14, $15, $16, $17, $18
         )
         returning id`,
        [
          schoolId,
          singleQty,
          packageQty,
          priceSingle,
          pricePackage,
          calc.basePriceIdr,
          calc.saldoTopupUsedIdr,
          calc.saldoUniqueUsedIdr,
          calc.feeAmountIdr,
          calc.uniqueCodeIdr,
          calc.totalDueIdr,
          calc.isFullyCoveredByBalance ? null : input.paymentMethod ?? null,
          calc.isFullyCoveredByBalance || input.paymentMethod !== "transfer"
            ? null
            : input.bankAccountId ?? null,
          invoiceNumber,
          invoiceYear,
          invoiceSeq,
          validUntil.toISOString(),
          userId,
        ]
      );
      const submissionId = inserted[0].id;

      if (calc.saldoTopupUsedIdr > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances set topup_balance_idr = topup_balance_idr - $1 where school_id = $2`,
          [calc.saldoTopupUsedIdr, schoolId]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'topup', 'out', $2, 'submission_hold', $3, $4)`,
          [schoolId, calc.saldoTopupUsedIdr, submissionId, `Penahanan saldo untuk ${invoiceNumber}`]
        );
      }
      if (calc.saldoUniqueUsedIdr > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances set unique_code_balance_idr = unique_code_balance_idr - $1 where school_id = $2`,
          [calc.saldoUniqueUsedIdr, schoolId]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'unique_code', 'out', $2, 'submission_hold', $3, $4)`,
          [schoolId, calc.saldoUniqueUsedIdr, submissionId, `Penahanan saldo kode unik untuk ${invoiceNumber}`]
        );
      }

      return {
        submissionId,
        invoiceNumber,
        schoolName: school.name,
        timezone: school.timezone,
        itemDescription: `Add-on Kuota (${singleQty} tunggal, ${packageQty} paket)`,
        validUntil,
        calc,
        paymentMethod: calc.isFullyCoveredByBalance ? null : input.paymentMethod ?? null,
      };
    });

    const pdfBuf = buildInvoicePdfBuffer({
      invoiceNumber: out.invoiceNumber,
      kind: "quota_addon",
      schoolName: out.schoolName,
      itemDescription: out.itemDescription,
      basePriceIdr: out.calc.basePriceIdr,
      discountAmountIdr: 0,
      saldoTopupUsedIdr: out.calc.saldoTopupUsedIdr,
      saldoUniqueUsedIdr: out.calc.saldoUniqueUsedIdr,
      feeAmountIdr: out.calc.feeAmountIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      totalDueIdr: out.calc.totalDueIdr,
      paymentMethod: out.paymentMethod,
      validUntil: out.validUntil,
      timezone: out.timezone,
      statusLabel: "Menunggu Verifikasi",
    });

    const pdfPath = buildInvoicePdfPath(schoolId, out.invoiceNumber);
    await uploadToStorage(pdfPath, pdfBuf, "application/pdf").catch(() => undefined);

    const mail = buildInvoiceQuotaAddonEmail({
      invoiceNumber: out.invoiceNumber,
      schoolName: out.schoolName,
      itemDescription: out.itemDescription,
      basePriceIdr: out.calc.basePriceIdr,
      discountAmountIdr: 0,
      saldoTopupUsedIdr: out.calc.saldoTopupUsedIdr,
      saldoUniqueUsedIdr: out.calc.saldoUniqueUsedIdr,
      feeAmountIdr: out.calc.feeAmountIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      totalDueIdr: out.calc.totalDueIdr,
      paymentMethod: out.paymentMethod,
      validUntil: out.validUntil,
      timezone: out.timezone,
    });

    await sendLoggedEmail({
      schoolId,
      kind: "invoice_quota_addon",
      recipients: [userEmail],
      subject: mail.subject,
      html: mail.html,
      submissionId: out.submissionId,
      attachments: [
        {
          filename: `${out.invoiceNumber}.pdf`,
          contentType: "application/pdf",
          content: pdfBuf,
        },
      ],
    });

    return okResult({
      submissionId: out.submissionId,
      invoiceNumber: out.invoiceNumber,
      totalDueIdr: out.calc.totalDueIdr,
      uniqueCodeIdr: out.calc.uniqueCodeIdr,
      isFullyCoveredByBalance: out.calc.isFullyCoveredByBalance,
    });
  } catch (err) {
    const e = err as { code?: string; constraint?: string; message?: string };
    if (e.code === "23505" && e.constraint === "payment_active_kind_uk") {
      return errResult(
        "CONFLICT",
        "Masih ada pengajuan add-on kuota yang menunggu verifikasi."
      );
    }
    return errResult("VALIDATION", e.message || "Gagal membuat pengajuan add-on kuota.");
  }
}

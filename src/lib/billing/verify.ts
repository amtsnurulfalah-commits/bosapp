import { withPlatformTx } from "@/lib/db/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";
import { computeNewSubscriptionPeriod } from "./calc";
import { buildInvoicePdfBuffer } from "@/lib/invoices/pdf";
import { buildInvoicePdfPath, uploadToStorage } from "@/lib/storage";
import { buildVerificationResultEmail } from "@/lib/email/templates/verification_result";
import { sendLoggedEmail } from "@/lib/email/send";

export type VerifyDecision =
  | { action: "approve"; receivedAmountIdr: number }
  | { action: "reject"; reason: string };

/**
 * Validasi nominal verifikasi §11.9 [F38]:
 * nominal yang diterima HARUS sama persis dengan total_due — selisih Rp1 pun ditolak.
 */
export function isExactVerificationAmount(
  expectedTotalDueIdr: number,
  receivedAmountIdr: number
): boolean {
  return Math.floor(expectedTotalDueIdr) === Math.floor(receivedAmountIdr);
}

/**
 * Verifikasi pengajuan pembayaran oleh Super Admin dalam satu transaksi database §11.10.
 */
export async function verifyPaymentSubmission(
  adminUserId: string,
  submissionId: string,
  decision: VerifyDecision
): Promise<ActionResult<{ status: "approved" | "rejected"; invoiceNumber: string }>> {
  if (decision.action === "reject" && (!decision.reason || decision.reason.trim().length < 3)) {
    return errResult("VALIDATION", "Alasan penolakan wajib diisi.");
  }

  try {
    const out = await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{
        id: string;
        school_id: string;
        kind: "package" | "topup" | "quota_addon";
        status: string;
        plan_id: string | null;
        topup_amount_idr: string | null;
        addon_single_qty: number;
        addon_package_qty: number;
        base_price_idr: string;
        discount_amount_idr: string;
        saldo_topup_used_idr: string;
        saldo_unique_used_idr: string;
        fee_amount_idr: string;
        unique_code_idr: number;
        total_due_idr: string;
        payment_method: "transfer" | "qris" | null;
        invoice_number: string;
        valid_until: Date;
        created_by: string;
      }>(
        ["payment_submissions"],
        `select * from payment_submissions where id = $1 for update`,
        [submissionId]
      );

      const sub = rows[0];
      if (!sub) throw new Error("Pengajuan pembayaran tidak ditemukan.");
      if (sub.status !== "pending_verification") {
        throw new Error("Pengajuan ini sudah diverifikasi atau dibatalkan sebelumnya.");
      }

      const { rows: schoolRows } = await tx.query<{
        name: string;
        timezone: string;
        active_subscription_id: string | null;
      }>(
        ["schools"],
        `select name, timezone, active_subscription_id from schools where id = $1 limit 1`,
        [sub.school_id]
      );
      const school = schoolRows[0];

      const { rows: creatorRows } = await tx.query<{ email: string }>(
        ["memberships"],
        `select u.email from "user" u where u.id = $1 limit 1`,
        [sub.created_by]
      );
      const recipientEmail = creatorRows[0]?.email ?? null;

      const totalDue = Number(sub.total_due_idr);
      const topupHeld = Number(sub.saldo_topup_used_idr);
      const uniqueHeld = Number(sub.saldo_unique_used_idr);
      const now = new Date();

      if (decision.action === "reject") {
        const reason = decision.reason.trim();
        await tx.query(
          ["payment_submissions"],
          `update payment_submissions
           set status = 'rejected', rejection_reason = $1, verified_by = $2, verified_at = $3, updated_at = now()
           where id = $4`,
          [reason, adminUserId, now.toISOString(), sub.id]
        );

        // Kembalikan saldo tertahan
        if (topupHeld > 0) {
          await tx.query(
            ["school_balances"],
            `update school_balances set topup_balance_idr = topup_balance_idr + $1 where school_id = $2`,
            [topupHeld, sub.school_id]
          );
          await tx.query(
            ["balance_transactions"],
            `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
             values ($1, 'topup', 'in', $2, 'hold_release', $3, $4)`,
            [sub.school_id, topupHeld, sub.id, `Pengembalian saldo ditolak ${sub.invoice_number}`]
          );
        }
        if (uniqueHeld > 0) {
          await tx.query(
            ["school_balances"],
            `update school_balances set unique_code_balance_idr = unique_code_balance_idr + $1 where school_id = $2`,
            [uniqueHeld, sub.school_id]
          );
          await tx.query(
            ["balance_transactions"],
            `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
             values ($1, 'unique_code', 'in', $2, 'hold_release', $3, $4)`,
            [sub.school_id, uniqueHeld, sub.id, `Pengembalian saldo kode unik ditolak ${sub.invoice_number}`]
          );
        }

        return {
          status: "rejected" as const,
          sub,
          schoolName: school?.name || "Sekolah",
          timezone: school?.timezone || "Asia/Jakarta",
          recipientEmail,
          summaryText: "",
          rejectionReason: reason,
        };
      }

      // APPROVE: nominal diterima HARUS sama persis [F38]
      if (!isExactVerificationAmount(totalDue, decision.receivedAmountIdr)) {
        throw new Error(
          `Nominal diterima (Rp${decision.receivedAmountIdr.toLocaleString("id-ID")}) tidak sama persis dengan total tagihan (Rp${totalDue.toLocaleString("id-ID")}). Selisih nominal wajib ditolak.`
        );
      }

      await tx.query(
        ["payment_submissions"],
        `update payment_submissions
         set status = 'approved', verified_by = $1, verified_at = $2, updated_at = now()
         where id = $3`,
        [adminUserId, now.toISOString(), sub.id]
      );

      // 1. Catat mutasi payment_applied bila ada saldo tertahan
      if (topupHeld > 0) {
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'topup', 'out', $2, 'payment_applied', $3, $4)`,
          [sub.school_id, topupHeld, sub.id, `Pemakaian saldo terverifikasi ${sub.invoice_number}`]
        );
      }
      if (uniqueHeld > 0) {
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'unique_code', 'out', $2, 'payment_applied', $3, $4)`,
          [sub.school_id, uniqueHeld, sub.id, `Pemakaian saldo kode unik terverifikasi ${sub.invoice_number}`]
        );
      }

      let summaryText = "Pembayaran telah diverifikasi.";

      // 2. Efek per jenis
      if (sub.kind === "topup") {
        const creditAmount = Number(sub.topup_amount_idr ?? 0) + sub.unique_code_idr;
        await tx.query(
          ["school_balances"],
          `update school_balances set topup_balance_idr = topup_balance_idr + $1 where school_id = $2`,
          [creditAmount, sub.school_id]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'topup', 'in', $2, 'topup_verified', $3, $4)`,
          [sub.school_id, creditAmount, sub.id, `Topup terverifikasi ${sub.invoice_number}`]
        );
        summaryText = `Saldo topup bertambah sebesar Rp${creditAmount.toLocaleString("id-ID")} (termasuk kode unik).`;
      } else if (sub.kind === "package" && sub.plan_id) {
        const { rows: planRows } = await tx.query<{
          name: string;
          duration_unit: "day" | "month";
          duration_value: number;
        }>(
          ["plans"],
          `select name, duration_unit, duration_value from plans where id = $1 limit 1`,
          [sub.plan_id]
        );
        const plan = planRows[0];
        if (!plan) throw new Error("Paket pada pengajuan tidak ditemukan.");

        // Cek apakah ada langganan berbayar aktif untuk penumpukan period_end §10.4
        let currentActiveEnd: Date | null = null;
        if (school?.active_subscription_id) {
          const { rows: curSub } = await tx.query<{
            status: string;
            source: string;
            period_end: Date;
          }>(
            ["subscriptions"],
            `select status, source, period_end from subscriptions where id = $1 limit 1`,
            [school.active_subscription_id]
          );
          if (curSub[0] && curSub[0].status === "active" && curSub[0].source !== "trial") {
            currentActiveEnd = new Date(curSub[0].period_end);
          }
        }

        const { periodStart, periodEnd } = computeNewSubscriptionPeriod(
          currentActiveEnd,
          now,
          { durationUnit: plan.duration_unit, durationValue: plan.duration_value }
        );

        const { rows: newSubRows } = await tx.query<{ id: string }>(
          ["subscriptions"],
          `insert into subscriptions (
             school_id, plan_id, status, source, period_start, period_end,
             payment_submission_id, verified_at
           )
           values ($1, $2, 'active', 'payment', $3, $4, $5, $3)
           returning id`,
          [
            sub.school_id,
            sub.plan_id,
            periodStart.toISOString(),
            periodEnd.toISOString(),
            sub.id,
          ]
        );
        const newSubId = newSubRows[0].id;

        // Buat baris subscription_email_usage kosong (reset kuota paket periode baru) [G41]
        await tx.query(
          ["subscriptions"],
          `insert into subscription_email_usage (subscription_id, single_used, package_used)
           values ($1, 0, 0) on conflict do nothing`,
          [newSubId]
        );

        await tx.query(
          ["schools"],
          `update schools set active_subscription_id = $1, status = 'active', updated_at = now() where id = $2`,
          [newSubId, sub.school_id]
        );

        summaryText = `Paket ${plan.name} aktif hingga ${periodEnd.toLocaleDateString("id-ID")}.`;
      } else if (sub.kind === "quota_addon") {
        await tx.query(
          ["schools"],
          `insert into school_addon_quota (school_id, single_remaining, package_remaining)
           values ($1, $2, $3)
           on conflict (school_id) do update
           set single_remaining = school_addon_quota.single_remaining + excluded.single_remaining,
               package_remaining = school_addon_quota.package_remaining + excluded.package_remaining`,
          [sub.school_id, sub.addon_single_qty, sub.addon_package_qty]
        );
        summaryText = `Kuota add-on bertambah: +${sub.addon_single_qty} kirim tunggal dan +${sub.addon_package_qty} kirim paket.`;
      }

      // 5. Akumulasi kode unik ke saldo kode unik (khusus package & quota_addon) [F32]
      if ((sub.kind === "package" || sub.kind === "quota_addon") && sub.unique_code_idr > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances set unique_code_balance_idr = unique_code_balance_idr + $1 where school_id = $2`,
          [sub.unique_code_idr, sub.school_id]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'unique_code', 'in', $2, 'unique_code_accum', $3, $4)`,
          [sub.school_id, sub.unique_code_idr, sub.id, `Akumulasi kode unik ${sub.invoice_number}`]
        );
      }

      return {
        status: "approved" as const,
        sub,
        schoolName: school?.name || "Sekolah",
        timezone: school?.timezone || "Asia/Jakarta",
        recipientEmail,
        summaryText,
        rejectionReason: undefined,
      };
    });

    // Update invoice PDF final di Storage & kirim email hasil verifikasi
    const pdfBuf = buildInvoicePdfBuffer({
      invoiceNumber: out.sub.invoice_number,
      kind: out.sub.kind,
      schoolName: out.schoolName,
      itemDescription:
        out.sub.kind === "topup"
          ? `Topup Saldo Rp${Number(out.sub.topup_amount_idr ?? 0).toLocaleString("id-ID")}`
          : out.sub.kind === "quota_addon"
            ? `Add-on Kuota (${out.sub.addon_single_qty} tunggal, ${out.sub.addon_package_qty} paket)`
            : "Langganan Paket BOSAPP",
      basePriceIdr: Number(out.sub.base_price_idr),
      discountAmountIdr: Number(out.sub.discount_amount_idr),
      saldoTopupUsedIdr: Number(out.sub.saldo_topup_used_idr),
      saldoUniqueUsedIdr: Number(out.sub.saldo_unique_used_idr),
      feeAmountIdr: Number(out.sub.fee_amount_idr),
      uniqueCodeIdr: out.sub.unique_code_idr,
      totalDueIdr: Number(out.sub.total_due_idr),
      paymentMethod: out.sub.payment_method,
      validUntil: new Date(out.sub.valid_until),
      timezone: out.timezone,
      statusLabel: out.status === "approved" ? "LUNAS / DISETUJUI" : "DITOLAK",
    });

    const pdfPath = buildInvoicePdfPath(out.sub.school_id, out.sub.invoice_number);
    await uploadToStorage(pdfPath, pdfBuf, "application/pdf").catch(() => undefined);

    if (out.recipientEmail) {
      const mail = buildVerificationResultEmail({
        schoolName: out.schoolName,
        invoiceNumber: out.sub.invoice_number,
        approved: out.status === "approved",
        summaryText: out.summaryText,
        rejectionReason: out.rejectionReason,
      });

      await sendLoggedEmail({
        schoolId: out.sub.school_id,
        kind: "verification_result",
        recipients: [out.recipientEmail],
        subject: mail.subject,
        html: mail.html,
        submissionId: out.sub.id,
        attachments:
          out.status === "approved"
            ? [
                {
                  filename: `${out.sub.invoice_number}.pdf`,
                  contentType: "application/pdf",
                  content: pdfBuf,
                },
              ]
            : undefined,
      });
    }

    return okResult({
      status: out.status,
      invoiceNumber: out.sub.invoice_number,
    });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal memverifikasi pembayaran."
    );
  }
}

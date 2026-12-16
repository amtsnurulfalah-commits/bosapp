import { formatRupiah } from "@/lib/format/idr";
import { formatDateID } from "@/lib/format/date";
import { renderEmailShell } from "./layout";

export interface InvoiceEmailParams {
  invoiceNumber: string;
  schoolName: string;
  itemDescription: string;
  basePriceIdr: number;
  discountAmountIdr: number;
  saldoTopupUsedIdr: number;
  saldoUniqueUsedIdr: number;
  feeAmountIdr: number;
  uniqueCodeIdr: number;
  totalDueIdr: number;
  paymentMethod: "transfer" | "qris" | null;
  bankInstruction?: string;
  validUntil: Date;
  timezone?: string;
}

function renderInvoiceTable(p: InvoiceEmailParams): string {
  const rows: string[] = [
    `<tr><td style="padding:6px 0;color:#64748b;">Item</td><td style="padding:6px 0;text-align:right;font-weight:600;">${p.itemDescription}</td></tr>`,
    `<tr><td style="padding:6px 0;color:#64748b;">Harga Dasar</td><td style="padding:6px 0;text-align:right;">${formatRupiah(p.basePriceIdr, { withSpace: true })}</td></tr>`,
  ];
  if (p.discountAmountIdr > 0) {
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b;">Diskon Perpanjangan</td><td style="padding:6px 0;text-align:right;color:#16a34a;">-${formatRupiah(p.discountAmountIdr, { withSpace: true })}</td></tr>`
    );
  }
  if (p.saldoTopupUsedIdr > 0) {
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b;">Pemakaian Saldo Topup</td><td style="padding:6px 0;text-align:right;color:#16a34a;">-${formatRupiah(p.saldoTopupUsedIdr, { withSpace: true })}</td></tr>`
    );
  }
  if (p.saldoUniqueUsedIdr > 0) {
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b;">Pemakaian Saldo Kode Unik</td><td style="padding:6px 0;text-align:right;color:#16a34a;">-${formatRupiah(p.saldoUniqueUsedIdr, { withSpace: true })}</td></tr>`
    );
  }
  rows.push(
    `<tr><td style="padding:6px 0;color:#64748b;">Biaya Layanan (Fee)</td><td style="padding:6px 0;text-align:right;">${formatRupiah(p.feeAmountIdr, { withSpace: true })}</td></tr>`
  );
  if (p.uniqueCodeIdr > 0) {
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b;">Kode Unik</td><td style="padding:6px 0;text-align:right;">${formatRupiah(p.uniqueCodeIdr, { withSpace: true })}</td></tr>`
    );
  }
  rows.push(
    `<tr style="border-top:2px solid #e2e8f0;"><td style="padding:10px 0;font-weight:700;color:#0f172a;">Total Bayar</td><td style="padding:10px 0;text-align:right;font-weight:800;font-size:16px;color:#4f46e5;">${formatRupiah(p.totalDueIdr, { withSpace: true })}</td></tr>`
  );

  const instr =
    p.totalDueIdr === 0
      ? "Seluruh tagihan ditutup oleh saldo. Pengajuan sedang menunggu verifikasi Super Admin."
      : p.paymentMethod === "qris"
        ? "Silakan pindai QRIS pada halaman Langgananku dan bayar nominal <strong>sama persis</strong> hingga digit terakhir."
        : `Silakan transfer ke ${p.bankInstruction || "rekening bank pada halaman Langgananku"} dengan nominal <strong>sama persis</strong> hingga digit terakhir.`;

  return `
    <p>Nomor Tagih: <strong style="font-family:monospace;">${p.invoiceNumber}</strong><br/>
    Berlaku hingga: <strong>${formatDateID(p.validUntil, p.timezone || "Asia/Jakarta")}</strong></p>
    <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:13px;">
      <tbody>${rows.join("")}</tbody>
    </table>
    <div style="padding:12px 14px;background:#eef2ff;border-radius:10px;font-size:13px;color:#312e81;">
      ${instr}
    </div>
  `;
}

export function buildInvoicePackageEmail(p: InvoiceEmailParams) {
  return {
    subject: `Invoice Langganan ${p.invoiceNumber} — BOSAPP`,
    html: renderEmailShell({
      title: `Invoice Paket ${p.invoiceNumber}`,
      bodyHtml: `<p>Halo Admin <strong>${p.schoolName}</strong>, berikut rincian pengajuan paket langganan Anda:</p>${renderInvoiceTable(p)}`,
    }),
  };
}

export function buildInvoiceTopupEmail(p: InvoiceEmailParams) {
  return {
    subject: `Invoice Topup Saldo ${p.invoiceNumber} — BOSAPP`,
    html: renderEmailShell({
      title: `Invoice Topup ${p.invoiceNumber}`,
      bodyHtml: `<p>Halo Admin <strong>${p.schoolName}</strong>, berikut rincian pengajuan topup saldo Anda:</p>${renderInvoiceTable(p)}`,
    }),
  };
}

export function buildInvoiceQuotaAddonEmail(p: InvoiceEmailParams) {
  return {
    subject: `Invoice Add-On Kuota ${p.invoiceNumber} — BOSAPP`,
    html: renderEmailShell({
      title: `Invoice Add-On Kuota ${p.invoiceNumber}`,
      bodyHtml: `<p>Halo Admin <strong>${p.schoolName}</strong>, berikut rincian pembelian add-on kuota kirim email Anda:</p>${renderInvoiceTable(p)}`,
    }),
  };
}

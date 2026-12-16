import { buildPdfBufferFromLines } from "@/lib/print/pdf";
import { formatRupiah } from "@/lib/format/idr";
import { formatDateID } from "@/lib/format/date";

export interface InvoicePdfData {
  invoiceNumber: string;
  kind: "package" | "topup" | "quota_addon";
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
  statusLabel: string;
}

/**
 * Membangun Invoice PDF profesional dengan rincian lengkap §11.6 & §14.2:
 * item, harga, diskon, pemakaian saldo per tipe, fee (baris terpisah),
 * kode unik, total akhir, instruksi pembayaran, dan masa berlaku pengajuan.
 */
export function buildInvoicePdfBuffer(data: InvoicePdfData): Buffer {
  const tz = data.timezone || "Asia/Jakarta";
  const kindTitle =
    data.kind === "package"
      ? "INVOICE LANGGANAN PAKET BOSAPP"
      : data.kind === "topup"
        ? "INVOICE TOPUP SALDO BOSAPP"
        : "INVOICE ADD-ON KUOTA KIRIM EMAIL BOSAPP";

  const lines: string[] = [
    "================================================================",
    "BOSAPP — Platform Administrasi SPJ Dana BOS",
    "================================================================",
    `Nomor Tagih       : ${data.invoiceNumber}`,
    `Status            : ${data.statusLabel}`,
    `Satuan Pendidikan : ${data.schoolName}`,
    `Berlaku Hingga    : ${formatDateID(data.validUntil, tz)}`,
    "----------------------------------------------------------------",
    `Item              : ${data.itemDescription}`,
    `Harga Dasar       : ${formatRupiah(data.basePriceIdr, { withSpace: true })}`,
  ];

  if (data.discountAmountIdr > 0) {
    lines.push(
      `Diskon Perpanjangan : -${formatRupiah(data.discountAmountIdr, { withSpace: true })}`
    );
  }
  if (data.saldoTopupUsedIdr > 0) {
    lines.push(
      `Pemakaian Saldo Topup     : -${formatRupiah(data.saldoTopupUsedIdr, { withSpace: true })}`
    );
  }
  if (data.saldoUniqueUsedIdr > 0) {
    lines.push(
      `Pemakaian Saldo Kode Unik : -${formatRupiah(data.saldoUniqueUsedIdr, { withSpace: true })}`
    );
  }

  lines.push(
    `Biaya Layanan (Fee)       : ${formatRupiah(data.feeAmountIdr, { withSpace: true })}`
  );

  if (data.uniqueCodeIdr > 0) {
    lines.push(
      `Kode Unik Pembayaran      : ${formatRupiah(data.uniqueCodeIdr, { withSpace: true })}`
    );
  }

  lines.push("----------------------------------------------------------------");
  lines.push(
    `TOTAL YANG HARUS DIBAYAR  : ${formatRupiah(data.totalDueIdr, { withSpace: true })}`
  );
  lines.push("----------------------------------------------------------------");

  if (data.totalDueIdr === 0) {
    lines.push("Metode Pembayaran : Ditutup penuh oleh saldo (menunggu verifikasi Super Admin).");
  } else if (data.paymentMethod === "qris") {
    lines.push("Metode Pembayaran : QRIS BOSAPP (lihat gambar QRIS pada halaman Langgananku).");
    lines.push("Pastikan nominal transfer SAMA PERSIS hingga digit terakhir kode unik.");
  } else {
    lines.push("Metode Pembayaran : Transfer Bank");
    if (data.bankInstruction) {
      lines.push(`Tujuan Transfer   : ${data.bankInstruction}`);
    }
    lines.push("Pastikan nominal transfer SAMA PERSIS hingga digit terakhir kode unik.");
  }

  lines.push("================================================================");
  lines.push("Dokumen ini diterbitkan secara elektronik oleh BOSAPP.");

  return buildPdfBufferFromLines(kindTitle, lines);
}

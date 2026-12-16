import { renderEmailShell } from "./layout";

export function buildVerificationResultEmail(params: {
  schoolName: string;
  invoiceNumber: string;
  approved: boolean;
  summaryText: string;
  rejectionReason?: string;
}): { subject: string; html: string } {
  const statusWord = params.approved ? "Disetujui" : "Ditolak";
  const subject = `Pembayaran ${params.invoiceNumber} ${statusWord} — BOSAPP`;

  const html = renderEmailShell({
    title: `Hasil Verifikasi Pembayaran (${statusWord})`,
    bodyHtml: params.approved
      ? `
        <p>Halo Admin <strong>${params.schoolName}</strong>,</p>
        <p>Pengajuan dengan nomor tagih <strong style="font-family:monospace;">${params.invoiceNumber}</strong> telah <strong>DISETUJUI</strong> oleh Super Admin.</p>
        <div style="padding:12px 14px;background:#dcfce7;border-radius:10px;color:#15803d;font-size:13px;">
          ${params.summaryText}
        </div>
      `
      : `
        <p>Halo Admin <strong>${params.schoolName}</strong>,</p>
        <p>Mohon maaf, pengajuan dengan nomor tagih <strong style="font-family:monospace;">${params.invoiceNumber}</strong> <strong>DITOLAK</strong> oleh Super Admin.</p>
        <div style="padding:12px 14px;background:#fee2e2;border-radius:10px;color:#b91c1c;font-size:13px;">
          <strong>Alasan Penolakan:</strong> ${params.rejectionReason || "-"}
        </div>
        <p style="margin-top:14px;">Saldo tertahan (bila ada) telah dikembalikan otomatis. Anda dapat mengajukan ulang pada menu <strong>Langgananku</strong>.</p>
      `,
  });

  return { subject, html };
}

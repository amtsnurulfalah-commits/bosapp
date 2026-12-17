import { escapeHtml, renderEmailShell, resolveAppBaseUrl } from "./layout";

export function buildWelcomeEmail(params: {
  schoolName: string;
  adminName: string;
  trialDays: number;
  trialPrintLimit: number;
  appUrl?: string;
}): { subject: string; html: string } {
  const baseUrl = resolveAppBaseUrl(params.appUrl);
  const subject = `Selamat Datang di BOSAPP — ${params.schoolName}`;
  const html = renderEmailShell({
    title: "Selamat Datang di BOSAPP",
    appUrl: baseUrl,
    bodyHtml: `
      <p>Halo <strong>${escapeHtml(params.adminName)}</strong>,</p>
      <p>Pendaftaran <strong>${escapeHtml(params.schoolName)}</strong> di BOSAPP berhasil! Masa coba gratis <strong>${params.trialDays} hari</strong> telah aktif secara otomatis.</p>
      <ul style="padding-left:18px;margin:12px 0;">
        <li>Lengkapi profil sekolah, KOP surat, dan logo pada menu <strong>Pengaturan</strong>.</li>
        <li>Susun 10 tipe dokumen SPJ BOS yang saling terhubung dari Surat Pesanan hingga Surat Tanda Terima.</li>
        <li>Selama masa trial, Anda mendapatkan kuota cetak dokumen tunggal hingga <strong>${params.trialPrintLimit} kali</strong>.</li>
      </ul>
      <p style="margin-top:20px;">
        <a href="${baseUrl}/app/dashboard" style="display:inline-block;padding:12px 22px;background:linear-gradient(135deg,#4f46e5,#0ea5e9);color:#ffffff;font-weight:600;text-decoration:none;border-radius:10px;">
          Buka Dashboard BOSAPP
        </a>
      </p>
    `,
  });
  return { subject, html };
}

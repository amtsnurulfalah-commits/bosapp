import { escapeHtml, renderEmailShell, resolveAppBaseUrl } from "./layout";

export function buildUserInvitationEmail(params: {
  schoolName: string;
  role: "school_admin" | "school_staff";
  appUrl?: string;
}): { subject: string; html: string } {
  const baseUrl = resolveAppBaseUrl(params.appUrl);
  const roleLabel = params.role === "school_admin" ? "Admin Sekolah" : "Staf Sekolah";
  const subject = `Undangan Bergabung ke ${params.schoolName} di BOSAPP`;
  const html = renderEmailShell({
    title: "Undangan Pengguna BOSAPP",
    appUrl: baseUrl,
    bodyHtml: `
      <p>Halo,</p>
      <p>Anda diundang untuk bergabung ke satuan pendidikan <strong>${escapeHtml(params.schoolName)}</strong> sebagai <strong>${roleLabel}</strong> di BOSAPP.</p>
      <p>Klik tombol di bawah dan masuk menggunakan akun Google Anda yang menerima email ini:</p>
      <p style="margin-top:20px;">
        <a href="${baseUrl}/masuk" style="display:inline-block;padding:12px 22px;background:linear-gradient(135deg,#4f46e5,#0ea5e9);color:#ffffff;font-weight:600;text-decoration:none;border-radius:10px;">
          Masuk dengan Google
        </a>
      </p>
    `,
  });
  return { subject, html };
}

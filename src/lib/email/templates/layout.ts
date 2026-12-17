const DEFAULT_APP_URL = "https://mybosapp.vercel.app";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resolveAppBaseUrl(appUrl?: string): string {
  const raw = (appUrl || process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL).trim();
  const normalized = raw.replace(/\/+$/, "");
  return normalized || DEFAULT_APP_URL;
}

export function renderEmailShell(params: {
  title: string;
  bodyHtml: string;
  appUrl?: string;
}): string {
  const baseUrl = resolveAppBaseUrl(params.appUrl);
  const safeTitle = escapeHtml(params.title);
  const displayHost = baseUrl.replace(/^https?:\/\//i, "");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} — BOSAPP</title>
</head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Inter,Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 14px rgba(15,23,42,0.06);">
    <div style="background:linear-gradient(135deg,#312e81 0%,#4f46e5 55%,#0ea5e9 100%);padding:24px 28px;color:#ffffff;">
      <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;">BOSAPP</div>
      <div style="font-size:13px;opacity:0.9;margin-top:4px;">${safeTitle}</div>
    </div>
    <div style="padding:28px;font-size:14px;line-height:1.6;color:#334155;">
      ${params.bodyHtml}
    </div>
    <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
      Email otomatis dari <strong>BOSAPP</strong> &middot; <a href="${baseUrl}" style="color:#4f46e5;text-decoration:none;">${escapeHtml(displayHost)}</a>
    </div>
  </div>
</body>
</html>`;
}

export interface EmailAttachment {
  filename: string;
  contentType: string;
  content: Buffer;
}

export interface SendGmailParams {
  to: string[];
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
}

interface TokenCache {
  accessToken: string;
  expiresAtMs: number;
}

export type GmailErrorCode =
  | "INVALID_GRANT"
  | "AUTH_CONFIG"
  | "QUOTA"
  | "API_ERROR";

export class GmailApiError extends Error {
  readonly code: GmailErrorCode;
  readonly userMessage: string;

  constructor(code: GmailErrorCode, technicalMessage: string, userMessage: string) {
    super(technicalMessage);
    this.name = "GmailApiError";
    this.code = code;
    this.userMessage = userMessage;
  }
}

export function formatGmailUserError(err: unknown, fallback: string): string {
  if (err instanceof GmailApiError) {
    return err.userMessage;
  }
  return fallback;
}

export function parseGmailOAuthError(status: number, errText: string): GmailApiError {
  let oauthError = "";
  let oauthDesc = "";
  try {
    const parsed = JSON.parse(errText) as {
      error?: string;
      error_description?: string;
    };
    oauthError = (parsed.error || "").toLowerCase();
    oauthDesc = parsed.error_description || "";
  } catch {
    oauthError = "";
  }

  const technical = `Gagal memperbarui token Gmail API (${status}): ${errText}`;

  if (
    oauthError === "invalid_grant" ||
    /invalid_grant|expired or revoked/i.test(errText)
  ) {
    return new GmailApiError(
      "INVALID_GRANT",
      technical,
      "Token Gmail API telah kedaluwarsa atau dicabut (invalid_grant). Hubungi pengelola platform untuk memperbarui GMAIL_REFRESH_TOKEN. Pengguna terundang tetap dapat langsung masuk dengan Google."
    );
  }

  if (
    oauthError === "invalid_client" ||
    oauthError === "unauthorized_client" ||
    /invalid_client|unauthorized_client/i.test(errText)
  ) {
    return new GmailApiError(
      "AUTH_CONFIG",
      technical,
      "Konfigurasi OAuth Gmail API tidak valid. Hubungi pengelola platform BOSAPP."
    );
  }

  return new GmailApiError(
    "API_ERROR",
    oauthDesc ? `${technical} (${oauthDesc})` : technical,
    "Gagal menghubungkan layanan email Gmail API. Silakan coba lagi beberapa saat."
  );
}

let cachedToken: TokenCache | null = null;

export function isGmailConfigured(): boolean {
  return Boolean(
    process.env.GMAIL_CLIENT_ID &&
      process.env.GMAIL_CLIENT_SECRET &&
      process.env.GMAIL_REFRESH_TOKEN &&
      process.env.MAIL_FROM
  );
}

async function getGmailAccessToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && cachedToken.expiresAtMs - Date.now() > 60_000) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.GMAIL_CLIENT_ID?.trim();
  const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();

  if (!clientId || !clientSecret || !refreshToken) {
    cachedToken = null;
    throw new GmailApiError(
      "AUTH_CONFIG",
      "Kredensial Gmail API (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN) belum dikonfigurasi.",
      "Layanan pengiriman email belum dikonfigurasi di server. Hubungi pengelola platform BOSAPP."
    );
  }

  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!resp.ok) {
    cachedToken = null;
    const errText = await resp.text().catch(() => "");
    throw parseGmailOAuthError(resp.status, errText);
  }

  const data = (await resp.json()) as { access_token: string; expires_in?: number };
  if (!data.access_token) {
    cachedToken = null;
    throw new GmailApiError(
      "API_ERROR",
      "Respons token Gmail API tidak memuat access_token.",
      "Layanan email tidak mengembalikan token akses yang valid. Silakan coba lagi."
    );
  }
  const expiresInSec = data.expires_in ?? 3500;
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + expiresInSec * 1000,
  };
  return data.access_token;
}

function encodeBase64Url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function encodeMimeHeader(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function buildRawMimeMessage(params: SendGmailParams): string {
  const mailFrom = process.env.MAIL_FROM || "bosapp.notif@gmail.com";
  const boundary = `bosapp_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const headers = [
    `From: BOSAPP <${mailFrom}>`,
    `To: ${params.to.join(", ")}`,
    `Subject: ${encodeMimeHeader(params.subject)}`,
    "MIME-Version: 1.0",
  ];

  if (!params.attachments || params.attachments.length === 0) {
    headers.push('Content-Type: text/html; charset="UTF-8"');
    headers.push("Content-Transfer-Encoding: base64");
    return `${headers.join("\r\n")}\r\n\r\n${Buffer.from(params.html, "utf8").toString("base64")}`;
  }

  headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);

  const parts: string[] = [
    `--${boundary}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(
      params.html,
      "utf8"
    ).toString("base64")}`,
  ];

  for (const att of params.attachments) {
    parts.push(
      `--${boundary}\r\nContent-Type: ${att.contentType}; name="${att.filename}"\r\nContent-Disposition: attachment; filename="${att.filename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${att.content.toString(
        "base64"
      )}`
    );
  }

  return `${headers.join("\r\n")}\r\n\r\n${parts.join("\r\n")}\r\n--${boundary}--`;
}

/**
 * Mengirim email via Gmail API (OAuth2 scope gmail.send) melalui HTTPS [I44].
 * Jika access token cache ditolak (401), otomatis refresh token 1 kali.
 */
export async function sendViaGmailApi(params: SendGmailParams): Promise<void> {
  const rawMime = buildRawMimeMessage(params);
  const encodedRaw = encodeBase64Url(rawMime);

  const postMessage = async (accessToken: string) =>
    fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: encodedRaw }),
    });

  const hadCachedToken = Boolean(cachedToken);
  let accessToken = await getGmailAccessToken(false);
  let resp = await postMessage(accessToken);

  if (resp.status === 401 && hadCachedToken) {
    cachedToken = null;
    accessToken = await getGmailAccessToken(true);
    resp = await postMessage(accessToken);
  }

  if (!resp.ok) {
    if (resp.status === 401) {
      cachedToken = null;
    }
    const errText = await resp.text().catch(() => "");
    if (resp.status === 429 || /quota/i.test(errText)) {
      throw new GmailApiError(
        "QUOTA",
        `Kuota harian pengiriman email Gmail tercapai (${resp.status}): ${errText}`,
        "Kuota harian pengiriman email Gmail tercapai (429). Silakan coba lagi nanti."
      );
    }
    throw new GmailApiError(
      "API_ERROR",
      `Pengiriman Gmail API gagal (${resp.status}): ${errText}`,
      "Pengiriman email gagal diproses oleh layanan Gmail. Silakan coba lagi beberapa saat."
    );
  }
}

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

let cachedToken: TokenCache | null = null;

export function isGmailConfigured(): boolean {
  return Boolean(
    process.env.GMAIL_CLIENT_ID &&
      process.env.GMAIL_CLIENT_SECRET &&
      process.env.GMAIL_REFRESH_TOKEN &&
      process.env.MAIL_FROM
  );
}

async function getGmailAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAtMs - Date.now() > 60_000) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Kredensial Gmail API (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN) belum dikonfigurasi."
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
    const errText = await resp.text().catch(() => "");
    throw new Error(`Gagal memperbarui token Gmail API (${resp.status}): ${errText}`);
  }

  const data = (await resp.json()) as { access_token: string; expires_in?: number };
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
 */
export async function sendViaGmailApi(params: SendGmailParams): Promise<void> {
  const accessToken = await getGmailAccessToken();
  const rawMime = buildRawMimeMessage(params);

  const resp = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        raw: encodeBase64Url(rawMime),
      }),
    }
  );

  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    if (resp.status === 429 || /quota/i.test(errText)) {
      throw new Error(
        "Kuota harian pengiriman email Gmail tercapai (429). Silakan coba lagi nanti."
      );
    }
    throw new Error(`Pengiriman Gmail API gagal (${resp.status}): ${errText}`);
  }
}

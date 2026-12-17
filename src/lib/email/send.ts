import { withPlatformTx } from "@/lib/db/platform";
import {
  formatGmailUserError,
  isGmailConfigured,
  sendViaGmailApi,
  type EmailAttachment,
} from "./gmail";

export type EmailLogKind =
  | "welcome"
  | "user_invitation"
  | "invoice_package"
  | "invoice_topup"
  | "invoice_quota_addon"
  | "verification_result"
  | "document_send";

export interface SendLoggedEmailParams {
  schoolId: string | null;
  kind: EmailLogKind;
  recipients: string[];
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
  submissionId?: string | null;
  documentId?: string | null;
  quotaKind?: "single" | "package" | null;
}

export interface SendLoggedEmailResult {
  sent: boolean;
  errorMessage?: string;
  userErrorMessage?: string;
}

/**
 * Mengirim email melalui relai Gmail API dan selalu mencatat hasilnya ke `email_logs`
 * (tidak ada kegagalan senyap) [I44][I46].
 */
export async function sendLoggedEmail(
  params: SendLoggedEmailParams
): Promise<SendLoggedEmailResult> {
  let status: "sent" | "failed" = "sent";
  let errorMessage: string | null = null;
  let userErrorMessage: string | null = null;

  if (!isGmailConfigured()) {
    status = "failed";
    errorMessage = "Relai Gmail API belum dikonfigurasi pada environment server.";
    userErrorMessage =
      "Layanan pengiriman email belum dikonfigurasi pada server. Hubungi pengelola platform BOSAPP.";
  } else {
    try {
      await sendViaGmailApi({
        to: params.recipients,
        subject: params.subject,
        html: params.html,
        attachments: params.attachments,
      });
    } catch (err) {
      status = "failed";
      errorMessage =
        err instanceof Error ? err.message : "Gagal mengirim email melalui Gmail API.";
      userErrorMessage = formatGmailUserError(
        err,
        "Gagal mengirim email melalui Gmail API. Silakan coba lagi nanti."
      );
    }
  }

  try {
    await withPlatformTx(async (tx) => {
      await tx.query(
        ["email_logs"],
        `insert into email_logs (
           school_id, kind, recipients, status, error_message,
           submission_id, document_id, quota_kind
         )
         values ($1, $2, $3::jsonb, $4, $5, $6, $7, $8)`,
        [
          params.schoolId,
          params.kind,
          JSON.stringify(params.recipients),
          status,
          errorMessage,
          params.submissionId ?? null,
          params.documentId ?? null,
          params.quotaKind ?? null,
        ]
      );
    });
  } catch {
    // Jangan timpa hasil pengiriman bila pencatatan log gagal
  }

  return status === "sent"
    ? { sent: true }
    : {
        sent: false,
        errorMessage: errorMessage ?? undefined,
        userErrorMessage: userErrorMessage ?? errorMessage ?? undefined,
      };
}

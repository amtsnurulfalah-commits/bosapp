import { getDocument } from "./queries";
import { getDocumentPackage } from "./related";
import { DOCUMENT_TYPE_META } from "./types";
import { sendDocumentEmailSchema } from "./send-schema";
import { getTenantSchool } from "@/lib/db/repositories/tenant";
import { normalizeKopLines } from "@/lib/tenant/helpers";
import { getPublicStorageUrl } from "@/lib/storage";
import {
  renderDocumentToPdfBuffer,
  renderPackageToPdfBuffer,
} from "@/lib/print/pdf";
import { getSchoolQuotaState } from "@/lib/quota/state";
import { decideQuotaConsumption } from "@/lib/quota/rules";
import { consumeEmailQuota } from "@/lib/quota/consume";
import { renderEmailShell } from "@/lib/email/templates/layout";
import { sendLoggedEmail } from "@/lib/email/send";
import { zodToFieldErrors } from "@/lib/zod/tenant";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";
import type { PrintSchoolProfile } from "@/components/print/KopHeader";

export { sendDocumentEmailSchema, MAX_EMAIL_RECIPIENTS } from "./send-schema";

export async function sendDocumentByEmail(
  userId: string,
  schoolId: string,
  rawInput: unknown
): Promise<ActionResult<{ sent: true; recipients: string[]; quotaSource: string }>> {
  const parsed = sendDocumentEmailSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali alamat email penerima (maksimal 2 penerima).",
      zodToFieldErrors(parsed.error)
    );
  }

  const { documentId, kind, recipients, note } = parsed.data;
  const uniqueRecipients = Array.from(new Set(recipients));

  const quotaState = await getSchoolQuotaState(schoolId);
  if (!quotaState) {
    return errResult("NOT_FOUND", "Data kuota sekolah tidak ditemukan.");
  }

  const decision = decideQuotaConsumption(quotaState, kind);
  if (!decision.allowed) {
    return errResult("FORBIDDEN", decision.reason);
  }

  const [doc, school] = await Promise.all([
    getDocument(userId, schoolId, documentId),
    getTenantSchool(userId, schoolId),
  ]);

  if (!doc || !school) {
    return errResult("NOT_FOUND", "Dokumen atau profil sekolah tidak ditemukan.");
  }

  const printSchool: PrintSchoolProfile = {
    institutionType: school.institutionType,
    name: school.name,
    shortName: school.shortName,
    npsn: school.npsn,
    nsm: school.nsm,
    headName: school.headName,
    treasurerName: school.treasurerName,
    address: school.address,
    timezone: school.timezone,
    kopLines: normalizeKopLines(school.kopLines),
    logoCount: school.logoCount,
    logoLeftUrl: getPublicStorageUrl(school.logoLeftPath),
    logoRightUrl: getPublicStorageUrl(school.logoRightPath),
  };

  let pdfBuffer: Buffer;
  let filename: string;
  let subject: string;
  const safeNum = doc.documentNumber.replace(/[^a-zA-Z0-9._-]/g, "_");
  const docLabel = DOCUMENT_TYPE_META[doc.type].label;

  if (kind === "package") {
    const pkgDocs = await getDocumentPackage(userId, schoolId, doc.id);
    pdfBuffer = await renderPackageToPdfBuffer(pkgDocs, printSchool);
    filename = `Paket-SPJ-${safeNum}.pdf`;
    subject = `Paket Dokumen SPJ (${pkgDocs.length} Dokumen) — ${doc.documentNumber} — ${school.name}`;
  } else {
    pdfBuffer = await renderDocumentToPdfBuffer(doc, printSchool);
    filename = `${doc.type}-${safeNum}.pdf`;
    subject = `${docLabel} ${doc.documentNumber} — ${school.name}`;
  }

  const html = renderEmailShell({
    title: kind === "package" ? "Kiriman Paket Dokumen SPJ" : `Kiriman ${docLabel}`,
    bodyHtml: `
      <p>Berikut terlampir berkas PDF <strong>${
        kind === "package" ? `Paket Dokumen SPJ (${doc.documentNumber})` : `${docLabel} (${doc.documentNumber})`
      }</strong> dari <strong>${school.name}</strong>.</p>
      ${note ? `<p style="padding:10px 12px;background:#f8fafc;border-left:3px solid #4f46e5;border-radius:6px;">${note}</p>` : ""}
      <p style="font-size:12px;color:#64748b;margin-top:16px;">Dikirim melalui BOSAPP.</p>
    `,
  });

  const sendResult = await sendLoggedEmail({
    schoolId,
    kind: "document_send",
    recipients: uniqueRecipients,
    subject,
    html,
    documentId: doc.id,
    quotaKind: kind,
    attachments: [
      {
        filename,
        contentType: "application/pdf",
        content: pdfBuffer,
      },
    ],
  });

  if (!sendResult.sent) {
    return errResult(
      "TRANSPORT",
      sendResult.errorMessage || "Gagal mengirim email dokumen."
    );
  }

  // Kurangi kuota tepat 1 hanya saat pengiriman berhasil [I43]
  const consumed = await consumeEmailQuota(schoolId, kind);
  return okResult({
    sent: true,
    recipients: uniqueRecipients,
    quotaSource: consumed.source || decision.source,
  });
}

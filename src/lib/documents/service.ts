import { withTenantTx } from "@/lib/db/tenant";
import { resolveTenantState } from "@/lib/tenant-state";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";
import { zodToFieldErrors } from "@/lib/zod/tenant";
import {
  computeBusinessDeadline,
  computeDocumentTotals,
  documentPayloadSchema,
  type DocumentPayload,
} from "./schemas";
import {
  derivePoIdForInvoiceFromDocs,
  loadTenantDocumentsForChain,
  validateSttTotalAgainstReceipt,
} from "./chain";

interface RefColumns {
  ref_po_id: string | null;
  ref_offer_id: string | null;
  ref_request_id: string | null;
  ref_baknh_id: string | null;
  ref_revisi_id: string | null;
  ref_approval_id: string | null;
  ref_invoice_id: string | null;
  ref_handover_id: string | null;
  ref_receipt_id: string | null;
}

function extractRefColumns(payload: DocumentPayload): RefColumns {
  const refs: RefColumns = {
    ref_po_id: null,
    ref_offer_id: null,
    ref_request_id: null,
    ref_baknh_id: null,
    ref_revisi_id: null,
    ref_approval_id: null,
    ref_invoice_id: null,
    ref_handover_id: null,
    ref_receipt_id: null,
  };

  if ("refPoId" in payload && payload.refPoId) refs.ref_po_id = payload.refPoId;
  if ("refOfferId" in payload && payload.refOfferId) refs.ref_offer_id = payload.refOfferId;
  if ("refBaknhId" in payload && payload.refBaknhId) refs.ref_baknh_id = payload.refBaknhId;
  if ("refRevisiId" in payload && payload.refRevisiId) refs.ref_revisi_id = payload.refRevisiId;
  if ("refApprovalId" in payload && payload.refApprovalId) {
    refs.ref_approval_id = payload.refApprovalId;
  }
  if ("refReceiptId" in payload && payload.refReceiptId) {
    refs.ref_receipt_id = payload.refReceiptId;
  }

  return refs;
}

function normalizeDeadlines(payload: DocumentPayload): DocumentPayload {
  if (payload.type === "SuratPesanan") {
    return {
      ...payload,
      deliveryDeadline: computeBusinessDeadline(payload.date, 5),
    };
  }
  if (payload.type === "SuratPersetujuanPemesanan") {
    return {
      ...payload,
      deliveryDeadline: computeBusinessDeadline(payload.date, 3),
    };
  }
  return payload;
}

export interface SavedDocumentResult {
  id: string;
  documentNumber: string;
  seq: number;
  year: number;
}

export async function createDocument(
  userId: string,
  schoolId: string,
  rawPayload: unknown
): Promise<ActionResult<SavedDocumentResult>> {
  const tenantState = await resolveTenantState(schoolId);
  if (tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      tenantState.reasonMessage ||
        "Status sekolah sedang hanya-baca. Aktifkan langganan di menu Langgananku."
    );
  }

  const parsed = documentPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali isian formulir dokumen.",
      zodToFieldErrors(parsed.error)
    );
  }

  let payload = normalizeDeadlines(parsed.data);
  const totals = computeDocumentTotals(payload);
  const refs = extractRefColumns(payload);

  // Aturan rantai server §8.4:
  // 1. Surat Tagihan tanpa PO eksplisit menurunkan PO dari rantai Persetujuan -> Penawaran/Revisi -> PO
  if (payload.type === "SuratTagihan" && !refs.ref_po_id && refs.ref_approval_id) {
    const chainDocs = await loadTenantDocumentsForChain(userId, schoolId);
    const derivedPoId = derivePoIdForInvoiceFromDocs(
      chainDocs,
      refs.ref_approval_id,
      null
    );
    if (derivedPoId) {
      refs.ref_po_id = derivedPoId;
      payload = { ...payload, refPoId: derivedPoId };
    }
  }

  // 2. Surat Tanda Terima dengan acuan Kuitansi wajib total Diterima === jumlah Kuitansi
  if (payload.type === "SuratTandaTerima" && refs.ref_receipt_id) {
    const receiptAmount = await withTenantTx(userId, async (client) => {
      const { rows } = await client.query<{ amount: string | null }>(
        `select coalesce(totals->>'grandTotal', data->>'amount') as amount
         from documents
         where id = $1 and school_id = $2 and type = 'Kuitansi'
         limit 1`,
        [refs.ref_receipt_id, schoolId]
      );
      return rows[0]?.amount ? Number(rows[0].amount) : null;
    });

    if (receiptAmount !== null) {
      const check = validateSttTotalAgainstReceipt(receiptAmount, payload.items);
      if (!check.ok) {
        return errResult("VALIDATION", check.message || "Total Diterima tidak sesuai Kuitansi.", {
          items: check.message || "Total Diterima wajib sama dengan jumlah Kuitansi acuan.",
        });
      }
    }
  }

  // Retry sekali apabila terjadi benturan unique index nomor dokumen [seksi 7]
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const saved = await withTenantTx(userId, async (client) => {
        const { rows: schoolRows } = await client.query<{ profile_completed: boolean }>(
          `select profile_completed from schools where id = $1 limit 1`,
          [schoolId]
        );
        if (!schoolRows[0]?.profile_completed) {
          throw Object.assign(
            new Error(
              "Profil satuan pendidikan belum lengkap. Lengkapi di menu Pengaturan terlebih dahulu."
            ),
            { code: "PROFILE_REQUIRED" }
          );
        }

        const { rows: numRows } = await client.query<{
          seq_out: number;
          year_out: number;
          document_number: string;
        }>(
          `select seq_out, year_out, document_number
           from bos_issue_document_number($1::uuid, $2::text, $3::date)`,
          [schoolId, payload.type, payload.date]
        );

        const issued = numRows[0];
        if (!issued) {
          throw new Error("Gagal menerbitkan nomor dokumen.");
        }

        const { rows: inserted } = await client.query<{ id: string }>(
          `insert into documents (
             school_id, type, document_number, seq, year, date,
             ref_po_id, ref_offer_id, ref_request_id, ref_baknh_id, ref_revisi_id,
             ref_approval_id, ref_invoice_id, ref_handover_id, ref_receipt_id,
             data, totals, created_by
           )
           values (
             $1, $2, $3, $4, $5, $6::date,
             $7, $8, $9, $10, $11,
             $12, $13, $14, $15,
             $16::jsonb, $17::jsonb, $18
           )
           returning id`,
          [
            schoolId,
            payload.type,
            issued.document_number,
            issued.seq_out,
            issued.year_out,
            payload.date,
            refs.ref_po_id,
            refs.ref_offer_id,
            refs.ref_request_id,
            refs.ref_baknh_id,
            refs.ref_revisi_id,
            refs.ref_approval_id,
            refs.ref_invoice_id,
            refs.ref_handover_id,
            refs.ref_receipt_id,
            JSON.stringify(payload),
            JSON.stringify(totals),
            userId,
          ]
        );

        return {
          id: inserted[0].id,
          documentNumber: issued.document_number,
          seq: issued.seq_out,
          year: issued.year_out,
        };
      });

      return okResult(saved);
    } catch (error) {
      const errObj = error as { code?: string; message?: string };
      if (errObj.code === "PROFILE_REQUIRED") {
        return errResult("PROFILE_REQUIRED", errObj.message || "Profil sekolah belum lengkap.");
      }
      if (errObj.code === "23505" && attempt === 0) {
        continue;
      }
      if (errObj.code === "23505") {
        return errResult(
          "CONFLICT",
          "Terjadi benturan nomor dokumen. Silakan simpan ulang."
        );
      }
      return errResult("UNKNOWN", errObj.message || "Gagal menyimpan dokumen.");
    }
  }

  return errResult("CONFLICT", "Gagal menerbitkan nomor dokumen unik.");
}

/**
 * Mengubah dokumen tanpa mengubah `document_number`, `seq`, `year`, maupun `created_at` [seksi 7].
 */
export async function updateDocument(
  userId: string,
  schoolId: string,
  docId: string,
  rawPayload: unknown
): Promise<ActionResult<SavedDocumentResult>> {
  const tenantState = await resolveTenantState(schoolId);
  if (tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      tenantState.reasonMessage ||
        "Status sekolah sedang hanya-baca. Aktifkan langganan di menu Langgananku."
    );
  }

  const parsed = documentPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali isian formulir dokumen.",
      zodToFieldErrors(parsed.error)
    );
  }

  let payload = normalizeDeadlines(parsed.data);
  const totals = computeDocumentTotals(payload);
  const refs = extractRefColumns(payload);

  // Aturan rantai server §8.4:
  // 1. Surat Tagihan tanpa PO eksplisit menurunkan PO dari rantai Persetujuan -> Penawaran/Revisi -> PO
  if (payload.type === "SuratTagihan" && !refs.ref_po_id && refs.ref_approval_id) {
    const chainDocs = await loadTenantDocumentsForChain(userId, schoolId);
    const derivedPoId = derivePoIdForInvoiceFromDocs(
      chainDocs,
      refs.ref_approval_id,
      null
    );
    if (derivedPoId) {
      refs.ref_po_id = derivedPoId;
      payload = { ...payload, refPoId: derivedPoId };
    }
  }

  // 2. Surat Tanda Terima dengan acuan Kuitansi wajib total Diterima === jumlah Kuitansi
  if (payload.type === "SuratTandaTerima" && refs.ref_receipt_id) {
    const receiptAmount = await withTenantTx(userId, async (client) => {
      const { rows } = await client.query<{ amount: string | null }>(
        `select coalesce(totals->>'grandTotal', data->>'amount') as amount
         from documents
         where id = $1 and school_id = $2 and type = 'Kuitansi'
         limit 1`,
        [refs.ref_receipt_id, schoolId]
      );
      return rows[0]?.amount ? Number(rows[0].amount) : null;
    });

    if (receiptAmount !== null) {
      const check = validateSttTotalAgainstReceipt(receiptAmount, payload.items);
      if (!check.ok) {
        return errResult("VALIDATION", check.message || "Total Diterima tidak sesuai Kuitansi.", {
          items: check.message || "Total Diterima wajib sama dengan jumlah Kuitansi acuan.",
        });
      }
    }
  }

  try {
    const updated = await withTenantTx(userId, async (client) => {
      const { rows: schoolRows } = await client.query<{ profile_completed: boolean }>(
        `select profile_completed from schools where id = $1 limit 1`,
        [schoolId]
      );
      if (!schoolRows[0]?.profile_completed) {
        throw Object.assign(
          new Error(
            "Profil satuan pendidikan belum lengkap. Lengkapi di menu Pengaturan terlebih dahulu."
          ),
          { code: "PROFILE_REQUIRED" }
        );
      }

      const { rows } = await client.query<{
        id: string;
        document_number: string;
        seq: number;
        year: number;
      }>(
        `update documents
         set
           date = $1::date,
           ref_po_id = $2,
           ref_offer_id = $3,
           ref_request_id = $4,
           ref_baknh_id = $5,
           ref_revisi_id = $6,
           ref_approval_id = $7,
           ref_invoice_id = $8,
           ref_handover_id = $9,
           ref_receipt_id = $10,
           data = $11::jsonb,
           totals = $12::jsonb,
           updated_at = now()
         where id = $13 and school_id = $14 and type = $15
         returning id, document_number, seq, year`,
        [
          payload.date,
          refs.ref_po_id,
          refs.ref_offer_id,
          refs.ref_request_id,
          refs.ref_baknh_id,
          refs.ref_revisi_id,
          refs.ref_approval_id,
          refs.ref_invoice_id,
          refs.ref_handover_id,
          refs.ref_receipt_id,
          JSON.stringify(payload),
          JSON.stringify(totals),
          docId,
          schoolId,
          payload.type,
        ]
      );

      if (!rows[0]) {
        throw Object.assign(new Error("Dokumen tidak ditemukan."), { code: "NOT_FOUND" });
      }

      return {
        id: rows[0].id,
        documentNumber: rows[0].document_number,
        seq: rows[0].seq,
        year: rows[0].year,
      };
    });

    return okResult(updated);
  } catch (error) {
    const errObj = error as { code?: string; message?: string };
    if (errObj.code === "PROFILE_REQUIRED") {
      return errResult("PROFILE_REQUIRED", errObj.message || "Profil sekolah belum lengkap.");
    }
    if (errObj.code === "NOT_FOUND") {
      return errResult("NOT_FOUND", errObj.message || "Dokumen tidak ditemukan.");
    }
    return errResult("UNKNOWN", errObj.message || "Gagal memperbarui dokumen.");
  }
}

export async function deleteDocument(
  userId: string,
  schoolId: string,
  role: "school_admin" | "school_staff",
  docId: string
): Promise<ActionResult<{ deleted: true }>> {
  if (role !== "school_admin") {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat menghapus dokumen.");
  }

  const tenantState = await resolveTenantState(schoolId);
  if (tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      tenantState.reasonMessage || "Status sekolah sedang hanya-baca."
    );
  }

  const removed = await withTenantTx(userId, async (client) => {
    const { rowCount } = await client.query(
      `delete from documents where id = $1 and school_id = $2`,
      [docId, schoolId]
    );
    return rowCount ?? 0;
  });

  if (removed === 0) {
    return errResult("NOT_FOUND", "Dokumen tidak ditemukan.");
  }
  return okResult({ deleted: true });
}

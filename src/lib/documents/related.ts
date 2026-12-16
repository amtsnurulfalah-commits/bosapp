import type { DocumentType } from "./types";
import type { DocumentRecord } from "./queries";
import {
  approvalAcuanToPoFromDocs,
  loadTenantDocumentsForChain,
} from "./chain";

export const WORKFLOW_STAGES = [
  { type: "SuratPenawaran" as const, label: "Penawaran" },
  { type: "SuratPersetujuanPemesanan" as const, label: "Persetujuan" },
  { type: "SuratTagihan" as const, label: "Tagihan" },
  { type: "BeritaAcaraSerahTerima" as const, label: "BA" },
  { type: "Kuitansi" as const, label: "Kuitansi" },
] as const;

export type WorkflowStageType = (typeof WORKFLOW_STAGES)[number]["type"];

export interface WorkflowStageStatus {
  type: WorkflowStageType;
  label: string;
  docId: string | null;
  documentNumber: string | null;
}

export interface RelatedDocSummary {
  id: string;
  type: DocumentType;
  documentNumber: string;
  date: string;
}

export interface RelatedDocumentsResult {
  workflowStages?: WorkflowStageStatus[];
  referenceDoc?: {
    found: boolean;
    doc?: RelatedDocSummary;
    manualNumber?: string;
  };
  relatedDocs: RelatedDocSummary[];
}

/**
 * Menghitung peta status alur per PO untuk `workflowChips` di daftar PO & `WorkflowStrip` [inventaris §6.3, §6.5].
 */
export function computeReferenceStatusMap(
  docs: readonly DocumentRecord[],
  poIds: readonly string[]
): Record<string, WorkflowStageStatus[]> {
  const map: Record<string, WorkflowStageStatus[]> = {};

  for (const poId of poIds) {
    const offer = docs.find((d) => d.type === "SuratPenawaran" && d.refPoId === poId);
    const approval = docs.find(
      (d) =>
        d.type === "SuratPersetujuanPemesanan" &&
        approvalAcuanToPoFromDocs(docs, d)?.id === poId
    );
    const invoice = docs.find(
      (d) =>
        d.type === "SuratTagihan" &&
        (d.refPoId === poId || (approval && d.refApprovalId === approval.id))
    );
    const handover = docs.find(
      (d) => d.type === "BeritaAcaraSerahTerima" && d.refPoId === poId
    );
    const receipt = docs.find((d) => d.type === "Kuitansi" && d.refPoId === poId);

    const lookup: Record<WorkflowStageType, DocumentRecord | undefined> = {
      SuratPenawaran: offer,
      SuratPersetujuanPemesanan: approval,
      SuratTagihan: invoice,
      BeritaAcaraSerahTerima: handover,
      Kuitansi: receipt,
    };

    map[poId] = WORKFLOW_STAGES.map((stage) => {
      const found = lookup[stage.type];
      return {
        type: stage.type,
        label: stage.label,
        docId: found?.id ?? null,
        documentNumber: found?.documentNumber ?? null,
      };
    });
  }

  return map;
}

/**
 * Menghitung dokumen terkait & dokumen acuan untuk panel pratinjau [seksi 8.5].
 */
export function computeRelatedDocuments(
  docs: readonly DocumentRecord[],
  doc: DocumentRecord
): RelatedDocumentsResult {
  const toSummary = (d: DocumentRecord): RelatedDocSummary => ({
    id: d.id,
    type: d.type,
    documentNumber: d.documentNumber,
    date: d.date,
  });

  if (doc.type === "SuratPesanan") {
    const statusMap = computeReferenceStatusMap(docs, [doc.id]);
    const children = docs.filter((d) => {
      if (d.id === doc.id) return false;
      if (d.refPoId === doc.id) return true;
      if (
        d.type === "SuratPersetujuanPemesanan" &&
        approvalAcuanToPoFromDocs(docs, d)?.id === doc.id
      ) {
        return true;
      }
      return false;
    });

    return {
      workflowStages: statusMap[doc.id] ?? [],
      relatedDocs: children.map(toSummary),
    };
  }

  const related = docs.filter((d) => {
    if (d.id === doc.id) return false;
    return (
      d.refPoId === doc.id ||
      d.refOfferId === doc.id ||
      d.refRequestId === doc.id ||
      d.refBaknhId === doc.id ||
      d.refRevisiId === doc.id ||
      d.refApprovalId === doc.id ||
      d.refInvoiceId === doc.id ||
      d.refHandoverId === doc.id ||
      d.refReceiptId === doc.id
    );
  });

  if (doc.type === "SuratPersetujuanPemesanan") {
    const targetRefId = doc.refRevisiId || doc.refOfferId;
    const foundRef = targetRefId ? docs.find((d) => d.id === targetRefId) : undefined;
    const manualNumber =
      "refOfferNumberManual" in doc.data ? doc.data.refOfferNumberManual : "";

    return {
      referenceDoc: foundRef
        ? { found: true, doc: toSummary(foundRef) }
        : manualNumber
          ? { found: false, manualNumber }
          : undefined,
      relatedDocs: related.map(toSummary),
    };
  }

  return {
    relatedDocs: related.map(toSummary),
  };
}

/**
 * Menyusun seluruh rantai pengadaan dari titik masuk PO atau Kuitansi sesuai urutan §8.6:
 * PO -> Penawaran -> [Permintaan -> BAKNH -> Revisi] -> Persetujuan -> Tagihan -> BA -> Kuitansi -> STT.
 * Fallback dokumen tunggal bila tidak ada PO terkait.
 */
export function buildDocumentPackageFromDocs(
  docs: readonly DocumentRecord[],
  entryDocId: string
): DocumentRecord[] {
  const entry = docs.find((d) => d.id === entryDocId);
  if (!entry) return [];

  let po: DocumentRecord | undefined;
  if (entry.type === "SuratPesanan") {
    po = entry;
  } else if (entry.type === "Kuitansi" && entry.refPoId) {
    po = docs.find((d) => d.id === entry.refPoId && d.type === "SuratPesanan");
  }

  if (!po) {
    return [entry];
  }

  const poId = po.id;
  const offer = docs.find((d) => d.type === "SuratPenawaran" && d.refPoId === poId);
  const spph = offer
    ? docs.find((d) => d.type === "SuratPermintaanPenurunanHarga" && d.refOfferId === offer.id)
    : undefined;
  const baknh = docs.find(
    (d) =>
      d.type === "BeritaAcaraKlarifikasiNegosiasiHarga" &&
      (d.refPoId === poId || (offer && d.refOfferId === offer.id))
  );
  const revisi = baknh
    ? docs.find((d) => d.type === "SuratPenawaranHargaRevisi" && d.refBaknhId === baknh.id)
    : undefined;
  const approval = docs.find(
    (d) =>
      d.type === "SuratPersetujuanPemesanan" &&
      approvalAcuanToPoFromDocs(docs, d)?.id === poId
  );
  const invoice = docs.find(
    (d) =>
      d.type === "SuratTagihan" &&
      (d.refPoId === poId || (approval && d.refApprovalId === approval.id))
  );
  const handover = docs.find(
    (d) => d.type === "BeritaAcaraSerahTerima" && d.refPoId === poId
  );
  const receipt =
    entry.type === "Kuitansi"
      ? entry
      : docs.find((d) => d.type === "Kuitansi" && d.refPoId === poId);
  const stt = receipt
    ? docs.find((d) => d.type === "SuratTandaTerima" && d.refReceiptId === receipt.id)
    : undefined;

  const ordered = [
    po,
    offer,
    spph,
    baknh,
    revisi,
    approval,
    invoice,
    handover,
    receipt,
    stt,
  ].filter((d): d is DocumentRecord => Boolean(d));

  return ordered.length > 0 ? ordered : [entry];
}

export async function getReferenceStatusMap(
  userId: string,
  schoolId: string,
  poIds: readonly string[]
): Promise<Record<string, WorkflowStageStatus[]>> {
  if (poIds.length === 0) return {};
  const docs = await loadTenantDocumentsForChain(userId, schoolId);
  return computeReferenceStatusMap(docs, poIds);
}

export async function getRelatedDocuments(
  userId: string,
  schoolId: string,
  doc: DocumentRecord
): Promise<RelatedDocumentsResult> {
  const docs = await loadTenantDocumentsForChain(userId, schoolId);
  return computeRelatedDocuments(docs, doc);
}

export async function getDocumentPackage(
  userId: string,
  schoolId: string,
  entryDocId: string
): Promise<DocumentRecord[]> {
  const docs = await loadTenantDocumentsForChain(userId, schoolId);
  return buildDocumentPackageFromDocs(docs, entryDocId);
}

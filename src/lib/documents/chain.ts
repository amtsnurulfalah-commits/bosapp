import { withTenantTx } from "@/lib/db/tenant";
import type { DocumentType } from "./types";
import type { DocumentRecord } from "./queries";

export interface AutofillPayload {
  sourceNumber: string;
  sourceDate: string;
  toastMessage: string;
  negotiated?: boolean;
  substitutedRefId?: string;
  substitutedRefField?: "refRevisiId" | "refOfferId";
  scalarFields: Record<string, string | number>;
  items?: Array<Record<string, string | number>>;
  lockedScalarFields: string[];
  lockedItemFields: string[];
}

function getSupplierFromDoc(doc: DocumentRecord): {
  supplierName: string;
  supplierAddress: string;
  supplierPic: string;
} {
  const d = doc.data as Record<string, unknown>;
  return {
    supplierName: String(d.supplierName ?? d.vendorName ?? ""),
    supplierAddress: String(d.supplierAddress ?? d.vendorLocation ?? ""),
    supplierPic: String(d.supplierPic ?? d.vendorPic ?? ""),
  };
}

function getItemsFromDoc(doc: DocumentRecord): Array<Record<string, unknown>> {
  const d = doc.data as Record<string, unknown>;
  return Array.isArray(d.items) ? (d.items as Array<Record<string, unknown>>) : [];
}

/**
 * Mencari apakah suatu Surat Penawaran sudah memiliki Penawaran Revisi pasca-negosiasi
 * (Penawaran -> BAKNH -> Revisi) [inventaris §8.3: _resolveOfferOrRevisi].
 */
export function resolveOfferOrRevisiFromDocs(
  docs: readonly DocumentRecord[],
  offerOrRevisiId: string
): { doc: DocumentRecord; negotiated: boolean } | null {
  const direct = docs.find((d) => d.id === offerOrRevisiId);
  if (!direct) return null;

  if (direct.type === "SuratPenawaranHargaRevisi") {
    return { doc: direct, negotiated: true };
  }

  if (direct.type === "SuratPenawaran") {
    // Cari BAKNH yang menautkan Penawaran ini (atau PO yang sama)
    const baknh = docs.find(
      (d) =>
        d.type === "BeritaAcaraKlarifikasiNegosiasiHarga" &&
        (d.refOfferId === direct.id || (direct.refPoId && d.refPoId === direct.refPoId))
    );
    if (baknh) {
      const revisi = docs.find(
        (d) => d.type === "SuratPenawaranHargaRevisi" && d.refBaknhId === baknh.id
      );
      if (revisi) {
        return { doc: revisi, negotiated: true };
      }
    }
  }

  return { doc: direct, negotiated: false };
}

/**
 * Memetakan Surat Persetujuan Pemesanan kembali ke PO asal, baik yang menautkan
 * Surat Penawaran langsung maupun Penawaran Revisi [inventaris §8.3: _approvalAcuanToPO].
 */
export function approvalAcuanToPoFromDocs(
  docs: readonly DocumentRecord[],
  approvalDoc: DocumentRecord
): DocumentRecord | null {
  if (approvalDoc.refPoId) {
    const directPo = docs.find((d) => d.id === approvalDoc.refPoId && d.type === "SuratPesanan");
    if (directPo) return directPo;
  }

  if (approvalDoc.refRevisiId) {
    const revisi = docs.find((d) => d.id === approvalDoc.refRevisiId);
    if (revisi?.refBaknhId) {
      const baknh = docs.find((d) => d.id === revisi.refBaknhId);
      if (baknh?.refPoId) {
        return docs.find((d) => d.id === baknh.refPoId && d.type === "SuratPesanan") ?? null;
      }
      if (baknh?.refOfferId) {
        const offer = docs.find((d) => d.id === baknh.refOfferId);
        if (offer?.refPoId) {
          return docs.find((d) => d.id === offer.refPoId && d.type === "SuratPesanan") ?? null;
        }
      }
    }
  }

  if (approvalDoc.refOfferId) {
    const offer = docs.find((d) => d.id === approvalDoc.refOfferId);
    if (offer?.refPoId) {
      return docs.find((d) => d.id === offer.refPoId && d.type === "SuratPesanan") ?? null;
    }
  }

  return null;
}

/**
 * Menurunkan PO untuk Surat Tagihan dari rantai Persetujuan -> Penawaran/Revisi -> PO
 * apabila PO tidak dipilih eksplisit [seksi 8.4].
 */
export function derivePoIdForInvoiceFromDocs(
  docs: readonly DocumentRecord[],
  refApprovalId?: string | null,
  explicitRefPoId?: string | null
): string | null {
  if (explicitRefPoId) return explicitRefPoId;
  if (!refApprovalId) return null;
  const approval = docs.find(
    (d) => d.id === refApprovalId && d.type === "SuratPersetujuanPemesanan"
  );
  if (!approval) return null;
  const po = approvalAcuanToPoFromDocs(docs, approval);
  return po?.id ?? null;
}

/**
 * Validasi total "Diterima" Surat Tanda Terima wajib sama dengan jumlah Kuitansi acuan [seksi 8.4].
 */
export function validateSttTotalAgainstReceipt(
  receiptAmount: number,
  sttItems: ReadonlyArray<{ received: number }>
): { ok: boolean; totalReceived: number; receiptAmount: number; message?: string } {
  const totalReceived = sttItems.reduce((sum, item) => sum + Math.floor(item.received || 0), 0);
  const ok = totalReceived === receiptAmount;
  return {
    ok,
    totalReceived,
    receiptAmount,
    message: ok
      ? undefined
      : `Total Diterima (${totalReceived.toLocaleString("id-ID")}) wajib sama persis dengan jumlah Kuitansi acuan (${receiptAmount.toLocaleString("id-ID")}).`,
  };
}

/**
 * PO -> Surat Penawaran: salin item dari PO, hanya unitPrice yang editable.
 */
export function computeOfferAutofillFromPo(
  docs: readonly DocumentRecord[],
  poId: string
): AutofillPayload | null {
  const po = docs.find((d) => d.id === poId && d.type === "SuratPesanan");
  if (!po) return null;
  const sup = getSupplierFromDoc(po);
  const items = getItemsFromDoc(po).map((it) => ({
    name: String(it.name ?? ""),
    spec: String(it.spec ?? ""),
    qty: Number(it.qty ?? 1),
    unit: String(it.unit ?? "buah"),
    unitPrice: 0,
  }));

  return {
    sourceNumber: po.documentNumber,
    sourceDate: po.date,
    toastMessage: `Data dari ${po.documentNumber} disalin.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress"],
    lockedItemFields: ["name", "spec", "qty", "unit"],
  };
}

/**
 * Penawaran -> SPPH: salin item Penawaran, hanya requestedPrice yang editable.
 */
export function computeSpphAutofillFromOffer(
  docs: readonly DocumentRecord[],
  offerId: string
): AutofillPayload | null {
  const offer = docs.find((d) => d.id === offerId && d.type === "SuratPenawaran");
  if (!offer) return null;
  const sup = getSupplierFromDoc(offer);
  const items = getItemsFromDoc(offer).map((it) => ({
    name: String(it.name ?? ""),
    spec: String(it.spec ?? ""),
    qty: Number(it.qty ?? 1),
    unit: String(it.unit ?? "buah"),
    unitPrice: Number(it.unitPrice ?? 0),
    requestedPrice: Number(it.unitPrice ?? 0),
  }));

  return {
    sourceNumber: offer.documentNumber,
    sourceDate: offer.date,
    toastMessage: `Data dari ${offer.documentNumber} disalin.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
      supplierPic: sup.supplierPic,
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress"],
    lockedItemFields: ["name", "spec", "qty", "unit", "unitPrice"],
  };
}

/**
 * SPPH / Penawaran -> BAKNH: unitPrice -> initialPrice, requestedPrice -> finalPrice [getBaknhItemsAutofill].
 */
export function computeBaknhItemsAutofill(
  docs: readonly DocumentRecord[],
  offerOrRequestId: string
): AutofillPayload | null {
  const direct = docs.find((d) => d.id === offerOrRequestId);
  if (!direct) return null;

  // Jika yang dipilih Penawaran, cari SPPH yang menautkan Penawaran ini
  const spph =
    direct.type === "SuratPermintaanPenurunanHarga"
      ? direct
      : docs.find(
          (d) =>
            d.type === "SuratPermintaanPenurunanHarga" && d.refOfferId === direct.id
        );

  const source = spph ?? direct;
  const sup = getSupplierFromDoc(source);
  const items = getItemsFromDoc(source).map((it) => ({
    name: String(it.name ?? ""),
    spec: String(it.spec ?? ""),
    qty: Number(it.qty ?? 1),
    unit: String(it.unit ?? "buah"),
    initialPrice: Number(it.unitPrice ?? 0),
    finalPrice: Number(it.requestedPrice ?? it.unitPrice ?? 0),
  }));

  return {
    sourceNumber: source.documentNumber,
    sourceDate: source.date,
    toastMessage: `Terisi otomatis dari ${source.documentNumber}.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
      supplierPic: sup.supplierPic,
      ...(direct.type === "SuratPenawaran" && direct.refPoId ? { refPoId: direct.refPoId } : {}),
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress"],
    lockedItemFields: ["name", "spec", "qty", "unit", "initialPrice"],
  };
}

/**
 * BAKNH -> Penawaran Revisi: item final dari BAKNH + spesifikasi dari Permintaan/Penawaran [getRevisiItemsAutofill].
 */
export function computeRevisiItemsAutofill(
  docs: readonly DocumentRecord[],
  baknhId: string
): AutofillPayload | null {
  const baknh = docs.find(
    (d) => d.id === baknhId && d.type === "BeritaAcaraKlarifikasiNegosiasiHarga"
  );
  if (!baknh) return null;

  const offer = baknh.refOfferId
    ? docs.find((d) => d.id === baknh.refOfferId)
    : undefined;
  const offerItems = offer ? getItemsFromDoc(offer) : [];

  const sup = getSupplierFromDoc(baknh);
  const items = getItemsFromDoc(baknh).map((it, idx) => {
    const fallbackSpec = String(offerItems[idx]?.spec ?? "");
    return {
      name: String(it.name ?? ""),
      spec: String(it.spec || fallbackSpec),
      qty: Number(it.qty ?? 1),
      unit: String(it.unit ?? "buah"),
      unitPrice: Number(it.finalPrice ?? 0),
    };
  });

  return {
    sourceNumber: baknh.documentNumber,
    sourceDate: baknh.date,
    toastMessage: `Terisi otomatis dari ${baknh.documentNumber}.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
      supplierPic: sup.supplierPic,
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress", "supplierPic"],
    lockedItemFields: ["name", "spec", "qty", "unit", "unitPrice"],
  };
}

/**
 * Penawaran (atau Revisi) -> Persetujuan Pemesanan: substitusi nomor & harga ke Revisi bila ada negosiasi
 * [getApprovalItemsAutofill + getApprovalRefAutofill].
 */
export function computeApprovalRefAndItemsAutofill(
  docs: readonly DocumentRecord[],
  offerOrRevisiId: string
): AutofillPayload | null {
  const resolved = resolveOfferOrRevisiFromDocs(docs, offerOrRevisiId);
  if (!resolved) return null;

  const { doc: source, negotiated } = resolved;
  const sup = getSupplierFromDoc(source);
  const items = getItemsFromDoc(source).map((it) => ({
    name: String(it.name ?? ""),
    spec: String(it.spec ?? ""),
    qty: Number(it.qty ?? 1),
    unit: String(it.unit ?? "buah"),
    unitPrice: Number(it.unitPrice ?? 0),
  }));

  return {
    sourceNumber: source.documentNumber,
    sourceDate: source.date,
    negotiated,
    substitutedRefId: source.id,
    substitutedRefField:
      source.type === "SuratPenawaranHargaRevisi" ? "refRevisiId" : "refOfferId",
    toastMessage: negotiated
      ? `Negosiasi terdeteksi — acuan & harga beralih ke ${source.documentNumber}.`
      : `Data dari ${source.documentNumber} disalin.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
      supplierPic: sup.supplierPic,
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress"],
    lockedItemFields: ["name", "spec", "qty", "unit", "unitPrice"],
  };
}

/**
 * Persetujuan -> Surat Tagihan: item + PIC vendor + turunkan PO [getApprovalAutofill].
 */
export function computeInvoiceAutofillFromApproval(
  docs: readonly DocumentRecord[],
  approvalId: string
): AutofillPayload | null {
  const approval = docs.find(
    (d) => d.id === approvalId && d.type === "SuratPersetujuanPemesanan"
  );
  if (!approval) return null;

  const po = approvalAcuanToPoFromDocs(docs, approval);
  const sup = getSupplierFromDoc(approval);
  // Jika PIC kosong pada Persetujuan, cari di Penawaran/Revisi sumber
  let pic = sup.supplierPic;
  if (!pic) {
    const srcId = approval.refRevisiId || approval.refOfferId;
    const src = srcId ? docs.find((d) => d.id === srcId) : undefined;
    if (src) pic = getSupplierFromDoc(src).supplierPic;
  }

  const items = getItemsFromDoc(approval).map((it) => ({
    name: String(it.name ?? ""),
    spec: String(it.spec ?? ""),
    qty: Number(it.qty ?? 1),
    unit: String(it.unit ?? "buah"),
    unitPrice: Number(it.unitPrice ?? 0),
  }));

  return {
    sourceNumber: approval.documentNumber,
    sourceDate: approval.date,
    toastMessage: `Data dari ${approval.documentNumber} disalin.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
      supplierPic: pic,
      ...(po ? { refPoId: po.id } : {}),
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress"],
    lockedItemFields: ["name", "spec", "qty", "unit", "unitPrice"],
  };
}

/**
 * PO -> BA Serah Terima: item dari Tagihan terkait PO (fallback PO), kondisi tetap editable [getHandoverItemsAutofill].
 */
export function computeHandoverItemsAutofill(
  docs: readonly DocumentRecord[],
  poId: string
): AutofillPayload | null {
  const po = docs.find((d) => d.id === poId && d.type === "SuratPesanan");
  if (!po) return null;

  const invoice = docs.find((d) => d.type === "SuratTagihan" && d.refPoId === po.id);
  const source = invoice ?? po;
  const sup = getSupplierFromDoc(source);

  const items = getItemsFromDoc(source).map((it) => ({
    name: String(it.name ?? ""),
    spec: String(it.spec ?? ""),
    qty: Number(it.qty ?? 1),
    unit: String(it.unit ?? "buah"),
    condition: "Baik",
  }));

  return {
    sourceNumber: source.documentNumber,
    sourceDate: source.date,
    toastMessage: `Terisi otomatis dari ${source.documentNumber}.`,
    scalarFields: {
      supplierName: sup.supplierName,
      supplierAddress: sup.supplierAddress,
      supplierPic: sup.supplierPic,
    },
    items,
    lockedScalarFields: ["supplierName", "supplierAddress"],
    lockedItemFields: ["name", "spec", "qty", "unit"], // condition tetap editable!
  };
}

/**
 * PO -> Kuitansi: jumlah & PIC dari Tagihan terkait PO (fallback Penawaran);
 * tanggal kuitansi & pembukuan dari BA Serah Terima terkait PO [getReceiptAutofill].
 */
export function computeReceiptAutofill(
  docs: readonly DocumentRecord[],
  poId: string
): AutofillPayload | null {
  const po = docs.find((d) => d.id === poId && d.type === "SuratPesanan");
  if (!po) return null;

  const invoice = docs.find((d) => d.type === "SuratTagihan" && d.refPoId === po.id);
  const offer = docs.find((d) => d.type === "SuratPenawaran" && d.refPoId === po.id);
  const handover = docs.find(
    (d) => d.type === "BeritaAcaraSerahTerima" && d.refPoId === po.id
  );

  const priceSource = invoice ?? offer;
  const sup = getSupplierFromDoc(priceSource ?? po);
  const amount = priceSource?.totals?.grandTotal ?? 0;

  return {
    sourceNumber: (priceSource ?? po).documentNumber,
    sourceDate: handover?.date ?? (priceSource ?? po).date,
    toastMessage: `Terisi otomatis dari rantai ${po.documentNumber}.`,
    scalarFields: {
      vendorName: sup.supplierName,
      vendorLocation: sup.supplierAddress,
      vendorPic: sup.supplierPic,
      ...(amount > 0 ? { amount } : {}),
      ...(handover ? { date: handover.date, bookkeepingDate: handover.date } : {}),
    },
    lockedScalarFields: ["vendorName", "vendorLocation"],
    lockedItemFields: [],
  };
}

/**
 * Kuitansi -> Surat Tanda Terima: muat jumlah acuan untuk validasi total Diterima.
 */
export function computeSttAutofillFromReceipt(
  docs: readonly DocumentRecord[],
  receiptId: string
): AutofillPayload | null {
  const receipt = docs.find((d) => d.id === receiptId && d.type === "Kuitansi");
  if (!receipt) return null;
  const amount = receipt.totals?.grandTotal ?? 0;
  return {
    sourceNumber: receipt.documentNumber,
    sourceDate: receipt.date,
    toastMessage: `Acuan Kuitansi ${receipt.documentNumber} dipilih (target total: Rp${amount.toLocaleString("id-ID")}).`,
    scalarFields: {
      _expectedReceiptAmount: amount,
    },
    lockedScalarFields: [],
    lockedItemFields: [],
  };
}

/**
 * Memuat seluruh dokumen tenant dalam satu transaksi untuk evaluasi rantai server-side.
 */
export async function loadTenantDocumentsForChain(
  userId: string,
  schoolId: string
): Promise<DocumentRecord[]> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      school_id: string;
      type: DocumentType;
      document_number: string;
      seq: number;
      year: number;
      date: Date | string;
      ref_po_id: string | null;
      ref_offer_id: string | null;
      ref_request_id: string | null;
      ref_baknh_id: string | null;
      ref_revisi_id: string | null;
      ref_approval_id: string | null;
      ref_invoice_id: string | null;
      ref_handover_id: string | null;
      ref_receipt_id: string | null;
      data: DocumentRecord["data"];
      totals: DocumentRecord["totals"];
      created_at: Date;
      updated_at: Date;
    }>(
      `select * from documents where school_id = $1 order by created_at desc`,
      [schoolId]
    );

    return rows.map((r) => ({
      id: r.id,
      schoolId: r.school_id,
      type: r.type,
      documentNumber: r.document_number,
      seq: r.seq,
      year: r.year,
      date:
        typeof r.date === "string"
          ? r.date.slice(0, 10)
          : `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, "0")}-${String(r.date.getDate()).padStart(2, "0")}`,
      refPoId: r.ref_po_id,
      refOfferId: r.ref_offer_id,
      refRequestId: r.ref_request_id,
      refBaknhId: r.ref_baknh_id,
      refRevisiId: r.ref_revisi_id,
      refApprovalId: r.ref_approval_id,
      refInvoiceId: r.ref_invoice_id,
      refHandoverId: r.ref_handover_id,
      refReceiptId: r.ref_receipt_id,
      data: r.data,
      totals: r.totals ?? { grandTotal: 0 },
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
  });
}

export async function resolveAutofillForTarget(
  userId: string,
  schoolId: string,
  targetType: DocumentType,
  sourceType: DocumentType,
  sourceId: string
): Promise<AutofillPayload | null> {
  const docs = await loadTenantDocumentsForChain(userId, schoolId);

  if (targetType === "SuratPenawaran" && sourceType === "SuratPesanan") {
    return computeOfferAutofillFromPo(docs, sourceId);
  }
  if (targetType === "SuratPermintaanPenurunanHarga" && sourceType === "SuratPenawaran") {
    return computeSpphAutofillFromOffer(docs, sourceId);
  }
  if (
    targetType === "BeritaAcaraKlarifikasiNegosiasiHarga" &&
    (sourceType === "SuratPenawaran" || sourceType === "SuratPermintaanPenurunanHarga")
  ) {
    return computeBaknhItemsAutofill(docs, sourceId);
  }
  if (
    targetType === "SuratPenawaranHargaRevisi" &&
    sourceType === "BeritaAcaraKlarifikasiNegosiasiHarga"
  ) {
    return computeRevisiItemsAutofill(docs, sourceId);
  }
  if (
    targetType === "SuratPersetujuanPemesanan" &&
    (sourceType === "SuratPenawaran" || sourceType === "SuratPenawaranHargaRevisi")
  ) {
    return computeApprovalRefAndItemsAutofill(docs, sourceId);
  }
  if (targetType === "SuratTagihan" && sourceType === "SuratPersetujuanPemesanan") {
    return computeInvoiceAutofillFromApproval(docs, sourceId);
  }
  if (targetType === "BeritaAcaraSerahTerima" && sourceType === "SuratPesanan") {
    return computeHandoverItemsAutofill(docs, sourceId);
  }
  if (targetType === "Kuitansi" && sourceType === "SuratPesanan") {
    return computeReceiptAutofill(docs, sourceId);
  }
  if (targetType === "SuratTandaTerima" && sourceType === "Kuitansi") {
    return computeSttAutofillFromReceipt(docs, sourceId);
  }

  return null;
}

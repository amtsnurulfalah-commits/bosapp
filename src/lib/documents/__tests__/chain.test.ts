import { describe, expect, it } from "vitest";
import type { DocumentRecord } from "../queries";
import {
  approvalAcuanToPoFromDocs,
  computeApprovalRefAndItemsAutofill,
  computeBaknhItemsAutofill,
  computeHandoverItemsAutofill,
  computeInvoiceAutofillFromApproval,
  computeOfferAutofillFromPo,
  computeReceiptAutofill,
  computeRevisiItemsAutofill,
  computeSpphAutofillFromOffer,
  derivePoIdForInvoiceFromDocs,
  validateSttTotalAgainstReceipt,
} from "../chain";
import {
  buildDocumentPackageFromDocs,
  computeReferenceStatusMap,
  computeRelatedDocuments,
} from "../related";

function makeDoc(partial: Partial<DocumentRecord> & Pick<DocumentRecord, "id" | "type" | "documentNumber" | "date" | "data">): DocumentRecord {
  return {
    schoolId: "school-1",
    seq: 1,
    year: 2026,
    refPoId: null,
    refOfferId: null,
    refRequestId: null,
    refBaknhId: null,
    refRevisiId: null,
    refApprovalId: null,
    refInvoiceId: null,
    refHandoverId: null,
    refReceiptId: null,
    totals: { grandTotal: 0 },
    createdAt: "2026-05-01T00:00:00.000Z",
    updatedAt: "2026-05-01T00:00:00.000Z",
    ...partial,
  };
}

const PO = makeDoc({
  id: "po-1",
  type: "SuratPesanan",
  documentNumber: "422.7/001/SPn/MTsNF/V/2026",
  date: "2026-05-01",
  data: {
    type: "SuratPesanan",
    date: "2026-05-01",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    deliveryDeadline: "2026-05-08",
    note: "",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim" }],
  },
});

const OFFER = makeDoc({
  id: "offer-1",
  type: "SuratPenawaran",
  documentNumber: "001/SP/V/2026",
  date: "2026-05-02",
  refPoId: "po-1",
  totals: { grandTotal: 600000 },
  data: {
    type: "SuratPenawaran",
    date: "2026-05-02",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refPoId: "po-1",
    refPoNumberManual: "",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim", unitPrice: 60000 }],
  },
});

const SPPH = makeDoc({
  id: "spph-1",
  type: "SuratPermintaanPenurunanHarga",
  documentNumber: "422.7/001/SPPH/MTsNF/V/2026",
  date: "2026-05-03",
  refOfferId: "offer-1",
  totals: { grandTotal: 520000 },
  data: {
    type: "SuratPermintaanPenurunanHarga",
    date: "2026-05-03",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refOfferId: "offer-1",
    refOfferNumberManual: "",
    items: [
      {
        name: "Kertas A4",
        spec: "80 gsm",
        qty: 10,
        unit: "rim",
        unitPrice: 60000,
        requestedPrice: 52000,
      },
    ],
  },
});

const BAKNH = makeDoc({
  id: "baknh-1",
  type: "BeritaAcaraKlarifikasiNegosiasiHarga",
  documentNumber: "422.7/001/BAKNH/MTsNF/V/2026",
  date: "2026-05-04",
  refPoId: "po-1",
  refOfferId: "offer-1",
  totals: { grandTotal: 540000, amountWords: "Lima ratus empat puluh ribu rupiah" },
  data: {
    type: "BeritaAcaraKlarifikasiNegosiasiHarga",
    date: "2026-05-04",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refPoId: "po-1",
    refPoNumberManual: "",
    refOfferId: "offer-1",
    refOfferNumberManual: "",
    items: [
      {
        name: "Kertas A4",
        spec: "",
        qty: 10,
        unit: "rim",
        initialPrice: 60000,
        finalPrice: 54000,
      },
    ],
  },
});

const REVISI = makeDoc({
  id: "revisi-1",
  type: "SuratPenawaranHargaRevisi",
  documentNumber: "001/SPHR/V/2026",
  date: "2026-05-05",
  refBaknhId: "baknh-1",
  totals: { grandTotal: 540000 },
  data: {
    type: "SuratPenawaranHargaRevisi",
    date: "2026-05-05",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refBaknhId: "baknh-1",
    refBaknhNumberManual: "",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim", unitPrice: 54000 }],
  },
});

const APPROVAL = makeDoc({
  id: "approval-1",
  type: "SuratPersetujuanPemesanan",
  documentNumber: "422.7/001/SPP/MTsNF/V/2026",
  date: "2026-05-06",
  refRevisiId: "revisi-1",
  totals: { grandTotal: 540000 },
  data: {
    type: "SuratPersetujuanPemesanan",
    date: "2026-05-06",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refRevisiId: "revisi-1",
    refOfferNumberManual: "",
    deliveryDeadline: "2026-05-11",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim", unitPrice: 54000 }],
  },
});

const INVOICE = makeDoc({
  id: "inv-1",
  type: "SuratTagihan",
  documentNumber: "001/ST/V/2026",
  date: "2026-05-08",
  refApprovalId: "approval-1",
  refPoId: "po-1",
  totals: { grandTotal: 540000 },
  data: {
    type: "SuratTagihan",
    date: "2026-05-08",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refApprovalId: "approval-1",
    refApprovalNumberManual: "",
    refPoId: "po-1",
    refPoNumberManual: "",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim", unitPrice: 54000 }],
  },
});

const HANDOVER = makeDoc({
  id: "ba-1",
  type: "BeritaAcaraSerahTerima",
  documentNumber: "422.7/001/BA/MTsNF/V/2026",
  date: "2026-05-09",
  refPoId: "po-1",
  data: {
    type: "BeritaAcaraSerahTerima",
    date: "2026-05-09",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi Santoso",
    refPoId: "po-1",
    refPoNumberManual: "",
    note: "",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim", condition: "Baik" }],
  },
});

const RECEIPT = makeDoc({
  id: "kw-1",
  type: "Kuitansi",
  documentNumber: "422.7/001/KW/MTsNF/V/2026",
  date: "2026-05-09",
  refPoId: "po-1",
  totals: { grandTotal: 540000, amountWords: "Lima ratus empat puluh ribu rupiah" },
  data: {
    type: "Kuitansi",
    date: "2026-05-09",
    bookkeepingDate: "2026-05-09",
    amount: 540000,
    refPoId: "po-1",
    refPoNumberManual: "",
    vendorName: "CV Maju Jaya",
    vendorLocation: "Jl. Raya 10",
    vendorPic: "Budi Santoso",
    proofNo: "BKK-01",
    activityCode: "05.05.01",
    usage: "Pembelian Kertas A4",
  },
});

const STT = makeDoc({
  id: "stt-1",
  type: "SuratTandaTerima",
  documentNumber: "422.7/001/STT/MTsNF/V/2026",
  date: "2026-05-10",
  refReceiptId: "kw-1",
  totals: { grandTotal: 540000, totalPph21: 0 },
  data: {
    type: "SuratTandaTerima",
    date: "2026-05-10",
    activityName: "Pengadaan ATK",
    activityMonth: "Mei 2026",
    refReceiptId: "kw-1",
    refReceiptNumberManual: "",
    items: [
      { name: "Budi", position: "Kurir", detail: "Pembayaran ATK", pph21: 0, received: 540000 },
    ],
  },
});

const ALL_DOCS = [PO, OFFER, SPPH, BAKNH, REVISI, APPROVAL, INVOICE, HANDOVER, RECEIPT, STT];

describe("Rantai pengadaan & resolver autofill (kriteria penerimaan 9)", () => {
  it("PO -> Penawaran menyalin item dengan harga editable", () => {
    const res = computeOfferAutofillFromPo(ALL_DOCS, "po-1");
    expect(res?.items?.[0]).toMatchObject({ name: "Kertas A4", qty: 10, unitPrice: 0 });
    expect(res?.lockedItemFields).not.toContain("unitPrice");
  });

  it("Penawaran -> SPPH menyalin harga vendor terkunci dan requestedPrice editable", () => {
    const res = computeSpphAutofillFromOffer(ALL_DOCS, "offer-1");
    expect(res?.items?.[0]).toMatchObject({ unitPrice: 60000, requestedPrice: 60000 });
    expect(res?.lockedItemFields).toContain("unitPrice");
    expect(res?.lockedItemFields).not.toContain("requestedPrice");
  });

  it("SPPH -> BAKNH memetakan unitPrice -> initialPrice dan requestedPrice -> finalPrice", () => {
    const res = computeBaknhItemsAutofill(ALL_DOCS, "offer-1");
    expect(res?.items?.[0]).toMatchObject({ initialPrice: 60000, finalPrice: 52000 });
  });

  it("BAKNH -> Revisi mengambil harga final dan melengkapi spesifikasi dari Penawaran", () => {
    const res = computeRevisiItemsAutofill(ALL_DOCS, "baknh-1");
    expect(res?.items?.[0]).toMatchObject({ spec: "80 gsm", unitPrice: 54000 });
  });

  it("Penawaran -> Persetujuan otomatis substitusi ke Penawaran Revisi bila ada negosiasi", () => {
    const res = computeApprovalRefAndItemsAutofill(ALL_DOCS, "offer-1");
    expect(res?.negotiated).toBe(true);
    expect(res?.sourceNumber).toBe("001/SPHR/V/2026");
    expect(res?.substitutedRefField).toBe("refRevisiId");
    expect(res?.substitutedRefId).toBe("revisi-1");
    expect(res?.items?.[0]?.unitPrice).toBe(54000);
  });

  it("Persetujuan -> Tagihan menurunkan PO secara otomatis bila tidak dipilih eksplisit", () => {
    const derivedPoId = derivePoIdForInvoiceFromDocs(ALL_DOCS, "approval-1", null);
    expect(derivedPoId).toBe("po-1");

    const invFill = computeInvoiceAutofillFromApproval(ALL_DOCS, "approval-1");
    expect(invFill?.scalarFields.refPoId).toBe("po-1");
    expect(invFill?.scalarFields.supplierPic).toBe("Budi Santoso");
  });

  it("PO/Tagihan -> BA Serah Terima menyalin item dengan kolom kondisi tetap editable", () => {
    const res = computeHandoverItemsAutofill(ALL_DOCS, "po-1");
    expect(res?.items?.[0]).toMatchObject({ name: "Kertas A4", condition: "Baik" });
    expect(res?.lockedItemFields).not.toContain("condition");
  });

  it("PO -> Kuitansi mengisi jumlah & PIC dari Tagihan dan tanggal dari BA Serah Terima", () => {
    const res = computeReceiptAutofill(ALL_DOCS, "po-1");
    expect(res?.scalarFields.amount).toBe(540000);
    expect(res?.scalarFields.vendorPic).toBe("Budi Santoso");
    expect(res?.scalarFields.date).toBe("2026-05-09");
    expect(res?.scalarFields.bookkeepingDate).toBe("2026-05-09");
  });

  it("Kuitansi -> STT memvalidasi total Diterima wajib sama persis dengan jumlah Kuitansi", () => {
    expect(validateSttTotalAgainstReceipt(540000, [{ received: 300000 }, { received: 240000 }]).ok).toBe(true);
    expect(validateSttTotalAgainstReceipt(540000, [{ received: 500000 }]).ok).toBe(false);
  });

  it("Cetak Paket menyusun 10 dokumen berurutan & _approvalAcuanToPO memetakan balik ke PO", () => {
    expect(approvalAcuanToPoFromDocs(ALL_DOCS, APPROVAL)?.id).toBe("po-1");

    const pkgFromKw = buildDocumentPackageFromDocs(ALL_DOCS, "kw-1");
    expect(pkgFromKw.map((d) => d.type)).toEqual([
      "SuratPesanan",
      "SuratPenawaran",
      "SuratPermintaanPenurunanHarga",
      "BeritaAcaraKlarifikasiNegosiasiHarga",
      "SuratPenawaranHargaRevisi",
      "SuratPersetujuanPemesanan",
      "SuratTagihan",
      "BeritaAcaraSerahTerima",
      "Kuitansi",
      "SuratTandaTerima",
    ]);

    const statusMap = computeReferenceStatusMap(ALL_DOCS, ["po-1"]);
    expect(statusMap["po-1"].every((s) => Boolean(s.docId))).toBe(true);

    const approvalRelated = computeRelatedDocuments(ALL_DOCS, APPROVAL);
    expect(approvalRelated.referenceDoc?.found).toBe(true);
    expect(approvalRelated.referenceDoc?.doc?.id).toBe("revisi-1");
  });
});

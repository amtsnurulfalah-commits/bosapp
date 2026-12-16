import type { DocumentType } from "./types";

export type ItemEditorVariant =
  | "qty-spec"
  | "priced-spec"
  | "condition-spec"
  | "nego"
  | "nego-final"
  | "receipt-tt"
  | null;

export interface ScalarFieldSpec {
  name: string;
  label: string;
  kind: "date" | "text" | "textarea" | "number" | "supplier" | "deadline";
  required?: boolean;
  placeholder?: string;
  readOnly?: boolean;
  deadlineBusinessDays?: number;
  fullWidth?: boolean;
}

export interface ReferenceFieldSpec {
  idField: string;
  manualField: string;
  sourceType: DocumentType;
  label: string;
}

export interface DocumentFormSpec {
  type: DocumentType;
  fields: ScalarFieldSpec[];
  references?: ReferenceFieldSpec[];
  itemEditor: ItemEditorVariant;
  thirdColumnKind: "supplier" | "amount" | "activity";
  thirdColumnLabel: string;
}

export const FORM_SPECS: Record<DocumentType, DocumentFormSpec> = {
  SuratPesanan: {
    type: "SuratPesanan",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "qty-spec",
    fields: [
      { name: "date", label: "Tanggal Surat", kind: "date", required: true },
      {
        name: "deliveryDeadline",
        label: "Tenggat Kirim (+5 hari kerja)",
        kind: "deadline",
        readOnly: true,
        deadlineBusinessDays: 5,
      },
      {
        name: "supplierName",
        label: "Nama Pemasok",
        kind: "supplier",
        required: true,
        placeholder: "Contoh: CV Maju Jaya",
      },
      {
        name: "supplierAddress",
        label: "Alamat Pemasok",
        kind: "text",
        placeholder: "Alamat lengkap pemasok",
      },
      {
        name: "note",
        label: "Catatan Tambahan",
        kind: "textarea",
        placeholder: "Opsional",
        fullWidth: true,
      },
    ],
  },

  SuratPenawaran: {
    type: "SuratPenawaran",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "priced-spec",
    references: [
      {
        idField: "refPoId",
        manualField: "refPoNumberManual",
        sourceType: "SuratPesanan",
        label: "Acuan Surat Pesanan (PO)",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Penawaran", kind: "date", required: true },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text", required: true },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text" },
    ],
  },

  SuratPermintaanPenurunanHarga: {
    type: "SuratPermintaanPenurunanHarga",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "nego",
    references: [
      {
        idField: "refOfferId",
        manualField: "refOfferNumberManual",
        sourceType: "SuratPenawaran",
        label: "Acuan Surat Penawaran",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Surat", kind: "date", required: true },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text" },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text" },
    ],
  },

  BeritaAcaraKlarifikasiNegosiasiHarga: {
    type: "BeritaAcaraKlarifikasiNegosiasiHarga",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "nego-final",
    references: [
      {
        idField: "refPoId",
        manualField: "refPoNumberManual",
        sourceType: "SuratPesanan",
        label: "Acuan Surat Pesanan (PO)",
      },
      {
        idField: "refOfferId",
        manualField: "refOfferNumberManual",
        sourceType: "SuratPenawaran",
        label: "Acuan Surat Penawaran",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Berita Acara", kind: "date", required: true },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text", required: true },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text" },
    ],
  },

  SuratPenawaranHargaRevisi: {
    type: "SuratPenawaranHargaRevisi",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "priced-spec",
    references: [
      {
        idField: "refBaknhId",
        manualField: "refBaknhNumberManual",
        sourceType: "BeritaAcaraKlarifikasiNegosiasiHarga",
        label: "Acuan Berita Acara Negosiasi (BAKNH)",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Penawaran Revisi", kind: "date", required: true },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text", required: true },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text" },
    ],
  },

  SuratPersetujuanPemesanan: {
    type: "SuratPersetujuanPemesanan",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "priced-spec",
    references: [
      {
        idField: "refOfferId",
        manualField: "refOfferNumberManual",
        sourceType: "SuratPenawaran",
        label: "Acuan Surat Penawaran (otomatis beralih ke Revisi bila ada negosiasi)",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Persetujuan", kind: "date", required: true },
      {
        name: "deliveryDeadline",
        label: "Tenggat Kirim (+3 hari kerja)",
        kind: "deadline",
        readOnly: true,
        deadlineBusinessDays: 3,
      },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text" },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text", fullWidth: true },
    ],
  },

  SuratTagihan: {
    type: "SuratTagihan",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "priced-spec",
    references: [
      {
        idField: "refApprovalId",
        manualField: "refApprovalNumberManual",
        sourceType: "SuratPersetujuanPemesanan",
        label: "Acuan Surat Persetujuan Pemesanan",
      },
      {
        idField: "refPoId",
        manualField: "refPoNumberManual",
        sourceType: "SuratPesanan",
        label: "Acuan Surat Pesanan (PO) — opsional, otomatis diturunkan dari Persetujuan",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Tagihan", kind: "date", required: true },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text", required: true },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text" },
    ],
  },

  BeritaAcaraSerahTerima: {
    type: "BeritaAcaraSerahTerima",
    thirdColumnKind: "supplier",
    thirdColumnLabel: "Pemasok",
    itemEditor: "condition-spec",
    references: [
      {
        idField: "refPoId",
        manualField: "refPoNumberManual",
        sourceType: "SuratPesanan",
        label: "Acuan Surat Pesanan (PO)",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Serah Terima", kind: "date", required: true },
      { name: "supplierName", label: "Nama Pemasok", kind: "supplier", required: true },
      { name: "supplierPic", label: "Nama PIC Pemasok", kind: "text", required: true },
      { name: "supplierAddress", label: "Alamat Pemasok", kind: "text" },
      {
        name: "note",
        label: "Catatan Serah Terima",
        kind: "textarea",
        placeholder: "Catatan kondisi penerimaan barang",
        fullWidth: true,
      },
    ],
  },

  Kuitansi: {
    type: "Kuitansi",
    thirdColumnKind: "amount",
    thirdColumnLabel: "Jumlah (Rp)",
    itemEditor: null,
    references: [
      {
        idField: "refPoId",
        manualField: "refPoNumberManual",
        sourceType: "SuratPesanan",
        label: "Acuan Surat Pesanan (PO) — opsional",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Kuitansi", kind: "date", required: true },
      { name: "bookkeepingDate", label: "Tanggal Pembukuan", kind: "date", required: true },
      { name: "amount", label: "Jumlah Uang (Rp)", kind: "number", required: true },
      { name: "proofNo", label: "No. Bukti Kas", kind: "text", placeholder: "Contoh: BKK-01" },
      { name: "vendorName", label: "Nama Pemasok / Penerima", kind: "supplier", required: true },
      { name: "vendorPic", label: "Nama PIC Penerima", kind: "text", required: true },
      { name: "vendorLocation", label: "Alamat / Lokasi Penerima", kind: "text" },
      { name: "activityCode", label: "Kode Kegiatan", kind: "text", placeholder: "Contoh: 05.05.01" },
      {
        name: "usage",
        label: "Untuk Pembayaran (Peruntukan)",
        kind: "textarea",
        required: true,
        placeholder: "Uraian pembayaran pengadaan barang/jasa BOS",
        fullWidth: true,
      },
    ],
  },

  SuratTandaTerima: {
    type: "SuratTandaTerima",
    thirdColumnKind: "activity",
    thirdColumnLabel: "Kegiatan",
    itemEditor: "receipt-tt",
    references: [
      {
        idField: "refReceiptId",
        manualField: "refReceiptNumberManual",
        sourceType: "Kuitansi",
        label: "Acuan Kuitansi — opsional (total Diterima wajib sama dengan Kuitansi)",
      },
    ],
    fields: [
      { name: "date", label: "Tanggal Tanda Terima", kind: "date", required: true },
      {
        name: "activityName",
        label: "Nama Kegiatan",
        kind: "text",
        required: true,
        placeholder: "Contoh: Honorarium Kegiatan Workshop",
      },
      {
        name: "activityMonth",
        label: "Bulan Kegiatan",
        kind: "text",
        required: true,
        placeholder: "Contoh: Desember 2026",
      },
    ],
  },
};

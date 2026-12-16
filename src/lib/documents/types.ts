export const TYPE_ORDER = [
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
] as const;

export type DocumentType = (typeof TYPE_ORDER)[number];

export interface DocumentTypeMeta {
  type: DocumentType;
  code: string;
  label: string;
  shortLabel: string;
  isVendorDoc: boolean;
  accentGradient: string;
}

export const DOCUMENT_TYPE_META: Record<DocumentType, DocumentTypeMeta> = {
  SuratPesanan: {
    type: "SuratPesanan",
    code: "SPn",
    label: "Surat Pesanan",
    shortLabel: "Pesanan",
    isVendorDoc: false,
    accentGradient: "from-indigo-500 to-blue-500",
  },
  SuratPenawaran: {
    type: "SuratPenawaran",
    code: "SP",
    label: "Surat Penawaran",
    shortLabel: "Penawaran",
    isVendorDoc: true,
    accentGradient: "from-sky-500 to-cyan-500",
  },
  SuratPermintaanPenurunanHarga: {
    type: "SuratPermintaanPenurunanHarga",
    code: "SPPH",
    label: "Surat Permintaan Penurunan Harga",
    shortLabel: "Penurunan Harga",
    isVendorDoc: false,
    accentGradient: "from-amber-500 to-orange-500",
  },
  BeritaAcaraKlarifikasiNegosiasiHarga: {
    type: "BeritaAcaraKlarifikasiNegosiasiHarga",
    code: "BAKNH",
    label: "Berita Acara Klarifikasi & Negosiasi Harga",
    shortLabel: "BAKNH",
    isVendorDoc: false,
    accentGradient: "from-violet-500 to-purple-500",
  },
  SuratPenawaranHargaRevisi: {
    type: "SuratPenawaranHargaRevisi",
    code: "SPHR",
    label: "Surat Penawaran Harga (Revisi)",
    shortLabel: "Penawaran Revisi",
    isVendorDoc: true,
    accentGradient: "from-fuchsia-500 to-pink-500",
  },
  SuratPersetujuanPemesanan: {
    type: "SuratPersetujuanPemesanan",
    code: "SPP",
    label: "Surat Persetujuan Pemesanan",
    shortLabel: "Persetujuan",
    isVendorDoc: false,
    accentGradient: "from-emerald-500 to-teal-500",
  },
  SuratTagihan: {
    type: "SuratTagihan",
    code: "ST",
    label: "Surat Tagihan",
    shortLabel: "Tagihan",
    isVendorDoc: true,
    accentGradient: "from-rose-500 to-red-500",
  },
  BeritaAcaraSerahTerima: {
    type: "BeritaAcaraSerahTerima",
    code: "BA",
    label: "Berita Acara Serah Terima",
    shortLabel: "BA Serah Terima",
    isVendorDoc: false,
    accentGradient: "from-teal-500 to-green-500",
  },
  Kuitansi: {
    type: "Kuitansi",
    code: "KW",
    label: "Kuitansi",
    shortLabel: "Kuitansi",
    isVendorDoc: false,
    accentGradient: "from-primary-600 to-accent",
  },
  SuratTandaTerima: {
    type: "SuratTandaTerima",
    code: "STT",
    label: "Surat Tanda Terima",
    shortLabel: "Tanda Terima",
    isVendorDoc: false,
    accentGradient: "from-cyan-600 to-blue-600",
  },
};

export function isValidDocumentType(value: string): value is DocumentType {
  return (TYPE_ORDER as readonly string[]).includes(value);
}

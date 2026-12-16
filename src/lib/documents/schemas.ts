import { z } from "zod";
import { DOCUMENT_LIMITS } from "./limits";
import { terbilangRupiah } from "@/lib/format/terbilang";

const isoDateField = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib berformat YYYY-MM-DD.");

const optionalUuid = z
  .string()
  .uuid("ID dokumen acuan tidak valid.")
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined));

const optionalManualRef = z
  .string()
  .trim()
  .max(
    DOCUMENT_LIMITS.MANUAL_REF_MAX,
    `Nomor acuan manual maksimal ${DOCUMENT_LIMITS.MANUAL_REF_MAX} karakter.`
  )
  .optional()
  .default("");

const requiredPersonOrVendor = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .max(DOCUMENT_LIMITS.NAME_MAX, `${label} maksimal ${DOCUMENT_LIMITS.NAME_MAX} karakter.`);

const optionalPersonOrVendor = (label: string) =>
  z
    .string()
    .trim()
    .max(DOCUMENT_LIMITS.NAME_MAX, `${label} maksimal ${DOCUMENT_LIMITS.NAME_MAX} karakter.`)
    .optional()
    .default("");

const optionalAddress = z
  .string()
  .trim()
  .max(
    DOCUMENT_LIMITS.ADDRESS_MAX,
    `Alamat maksimal ${DOCUMENT_LIMITS.ADDRESS_MAX} karakter.`
  )
  .optional()
  .default("");

const optionalNote = z
  .string()
  .trim()
  .max(DOCUMENT_LIMITS.NOTE_MAX, `Catatan maksimal ${DOCUMENT_LIMITS.NOTE_MAX} karakter.`)
  .optional()
  .default("");

const moneyInt = (label: string) =>
  z
    .number({ message: `${label} harus berupa angka.` })
    .int(`${label} harus bilangan bulat (tanpa sen).`)
    .min(DOCUMENT_LIMITS.AMOUNT_MIN, `${label} minimal Rp1.`)
    .max(
      DOCUMENT_LIMITS.AMOUNT_MAX,
      `${label} maksimal Rp999.999.999.`
    );

const nonNegativeMoneyInt = (label: string) =>
  z
    .number({ message: `${label} harus berupa angka.` })
    .int(`${label} harus bilangan bulat (tanpa sen).`)
    .min(0, `${label} tidak boleh negatif.`)
    .max(
      DOCUMENT_LIMITS.AMOUNT_MAX,
      `${label} maksimal Rp999.999.999.`
    );

const qtyInt = z
  .number({ message: "Volume/qty harus berupa angka." })
  .int("Volume/qty harus bilangan bulat.")
  .min(DOCUMENT_LIMITS.QTY_MIN, `Volume minimal ${DOCUMENT_LIMITS.QTY_MIN}.`)
  .max(DOCUMENT_LIMITS.QTY_MAX, `Volume maksimal ${DOCUMENT_LIMITS.QTY_MAX}.`);

const baseItemFields = {
  name: z
    .string()
    .trim()
    .min(1, "Nama barang/jasa wajib diisi.")
    .max(
      DOCUMENT_LIMITS.ITEM_NAME_MAX,
      `Nama barang maksimal ${DOCUMENT_LIMITS.ITEM_NAME_MAX} karakter.`
    ),
  spec: z
    .string()
    .trim()
    .max(
      DOCUMENT_LIMITS.ITEM_SPEC_MAX,
      `Spesifikasi maksimal ${DOCUMENT_LIMITS.ITEM_SPEC_MAX} karakter.`
    )
    .optional()
    .default(""),
  qty: qtyInt,
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi.")
    .max(DOCUMENT_LIMITS.UNIT_MAX, `Satuan maksimal ${DOCUMENT_LIMITS.UNIT_MAX} karakter.`),
};

export const qtySpecItemSchema = z.object(baseItemFields);

export const pricedSpecItemSchema = z.object({
  ...baseItemFields,
  unitPrice: moneyInt("Harga satuan"),
});

export const negoItemSchema = z.object({
  ...baseItemFields,
  unitPrice: moneyInt("Harga vendor"),
  requestedPrice: moneyInt("Harga tawaran"),
});

export const negoFinalItemSchema = z.object({
  ...baseItemFields,
  initialPrice: moneyInt("Harga awal"),
  finalPrice: moneyInt("Harga kesepakatan"),
});

export const conditionSpecItemSchema = z.object({
  ...baseItemFields,
  condition: z.enum(["Baik", "Rusak", "Kurang"], {
    message: "Kondisi harus Baik, Rusak, atau Kurang.",
  }),
});

export const receiptTtItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama penerima wajib diisi.")
    .max(
      DOCUMENT_LIMITS.STT_NAME_MAX,
      `Nama penerima maksimal ${DOCUMENT_LIMITS.STT_NAME_MAX} karakter.`
    ),
  position: z
    .string()
    .trim()
    .min(1, "Jabatan wajib diisi.")
    .max(
      DOCUMENT_LIMITS.STT_POSITION_MAX,
      `Jabatan maksimal ${DOCUMENT_LIMITS.STT_POSITION_MAX} karakter.`
    ),
  detail: z
    .string()
    .trim()
    .max(
      DOCUMENT_LIMITS.STT_DETAIL_MAX,
      `Rincian maksimal ${DOCUMENT_LIMITS.STT_DETAIL_MAX} karakter.`
    )
    .optional()
    .default(""),
  pph21: nonNegativeMoneyInt("PPh 21"),
  received: moneyInt("Jumlah diterima"),
});

function boundedItems<T extends z.ZodTypeAny>(schema: T) {
  return z
    .array(schema)
    .min(DOCUMENT_LIMITS.ITEMS_MIN, `Minimal ${DOCUMENT_LIMITS.ITEMS_MIN} item.`)
    .max(DOCUMENT_LIMITS.ITEMS_MAX, `Maksimal ${DOCUMENT_LIMITS.ITEMS_MAX} item per dokumen.`);
}

export const suratPesananSchema = z.object({
  type: z.literal("SuratPesanan"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  deliveryDeadline: z.string().optional().default(""),
  note: optionalNote,
  items: boundedItems(qtySpecItemSchema),
});

export const suratPenawaranSchema = z.object({
  type: z.literal("SuratPenawaran"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: requiredPersonOrVendor("Nama PIC pemasok"),
  refPoId: optionalUuid,
  refPoNumberManual: optionalManualRef,
  items: boundedItems(pricedSpecItemSchema),
});

export const suratPermintaanPenurunanHargaSchema = z.object({
  type: z.literal("SuratPermintaanPenurunanHarga"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: optionalPersonOrVendor("Nama PIC pemasok"),
  refOfferId: optionalUuid,
  refOfferNumberManual: optionalManualRef,
  items: boundedItems(negoItemSchema),
});

export const baknhSchema = z.object({
  type: z.literal("BeritaAcaraKlarifikasiNegosiasiHarga"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: requiredPersonOrVendor("Nama PIC pemasok"),
  refPoId: optionalUuid,
  refPoNumberManual: optionalManualRef,
  refOfferId: optionalUuid,
  refOfferNumberManual: optionalManualRef,
  items: boundedItems(negoFinalItemSchema),
});

export const suratPenawaranHargaRevisiSchema = z.object({
  type: z.literal("SuratPenawaranHargaRevisi"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: requiredPersonOrVendor("Nama PIC pemasok"),
  refBaknhId: optionalUuid,
  refBaknhNumberManual: optionalManualRef,
  items: boundedItems(pricedSpecItemSchema),
});

export const suratPersetujuanPemesananSchema = z.object({
  type: z.literal("SuratPersetujuanPemesanan"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: optionalPersonOrVendor("Nama PIC pemasok"),
  refOfferId: optionalUuid,
  refRevisiId: optionalUuid,
  refOfferNumberManual: optionalManualRef,
  deliveryDeadline: z.string().optional().default(""),
  items: boundedItems(pricedSpecItemSchema),
});

export const suratTagihanSchema = z.object({
  type: z.literal("SuratTagihan"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: requiredPersonOrVendor("Nama PIC pemasok"),
  refApprovalId: optionalUuid,
  refApprovalNumberManual: optionalManualRef,
  refPoId: optionalUuid,
  refPoNumberManual: optionalManualRef,
  items: boundedItems(pricedSpecItemSchema),
});

export const beritaAcaraSerahTerimaSchema = z.object({
  type: z.literal("BeritaAcaraSerahTerima"),
  date: isoDateField,
  supplierName: requiredPersonOrVendor("Nama pemasok"),
  supplierAddress: optionalAddress,
  supplierPic: requiredPersonOrVendor("Nama PIC pemasok"),
  refPoId: optionalUuid,
  refPoNumberManual: optionalManualRef,
  note: optionalNote,
  items: boundedItems(conditionSpecItemSchema),
});

export const kuitansiSchema = z.object({
  type: z.literal("Kuitansi"),
  date: isoDateField,
  amount: moneyInt("Jumlah uang"),
  refPoId: optionalUuid,
  refPoNumberManual: optionalManualRef,
  vendorName: requiredPersonOrVendor("Nama penerima / pemasok"),
  vendorLocation: optionalAddress,
  vendorPic: requiredPersonOrVendor("Nama PIC penerima"),
  proofNo: z
    .string()
    .trim()
    .max(DOCUMENT_LIMITS.PROOF_NO_MAX, `No. bukti kas maksimal ${DOCUMENT_LIMITS.PROOF_NO_MAX} karakter.`)
    .optional()
    .default(""),
  bookkeepingDate: isoDateField,
  activityCode: z
    .string()
    .trim()
    .max(
      DOCUMENT_LIMITS.ACTIVITY_CODE_MAX,
      `Kode kegiatan maksimal ${DOCUMENT_LIMITS.ACTIVITY_CODE_MAX} karakter.`
    )
    .optional()
    .default(""),
  usage: z
    .string()
    .trim()
    .min(1, "Peruntukan / uraian pembayaran wajib diisi.")
    .max(DOCUMENT_LIMITS.USAGE_MAX, `Peruntukan maksimal ${DOCUMENT_LIMITS.USAGE_MAX} karakter.`),
});

export const suratTandaTerimaSchema = z.object({
  type: z.literal("SuratTandaTerima"),
  date: isoDateField,
  activityName: z
    .string()
    .trim()
    .min(1, "Nama kegiatan wajib diisi.")
    .max(DOCUMENT_LIMITS.NAME_MAX, `Nama kegiatan maksimal ${DOCUMENT_LIMITS.NAME_MAX} karakter.`),
  activityMonth: z
    .string()
    .trim()
    .min(1, "Bulan kegiatan wajib diisi.")
    .max(40, "Bulan kegiatan maksimal 40 karakter."),
  refReceiptId: optionalUuid,
  refReceiptNumberManual: optionalManualRef,
  items: boundedItems(receiptTtItemSchema),
});

export const documentPayloadSchema = z.discriminatedUnion("type", [
  suratPesananSchema,
  suratPenawaranSchema,
  suratPermintaanPenurunanHargaSchema,
  baknhSchema,
  suratPenawaranHargaRevisiSchema,
  suratPersetujuanPemesananSchema,
  suratTagihanSchema,
  beritaAcaraSerahTerimaSchema,
  kuitansiSchema,
  suratTandaTerimaSchema,
]);

export type DocumentPayload = z.infer<typeof documentPayloadSchema>;

export interface DocumentTotals {
  grandTotal: number;
  amountWords?: string;
  totalPph21?: number;
}

/**
 * Menghitung grand total & terbilang per tipe dokumen [D16][inventaris §6.4].
 * - Tipe `nego` (SPPH) menotal `requestedPrice` (total tawaran madrasah).
 * - Kuitansi & BAKNH menghasilkan `amountWords` (terbilang).
 */
export function computeDocumentTotals(payload: DocumentPayload): DocumentTotals {
  switch (payload.type) {
    case "SuratPesanan":
    case "BeritaAcaraSerahTerima":
      return { grandTotal: 0 };

    case "SuratPenawaran":
    case "SuratPenawaranHargaRevisi":
    case "SuratPersetujuanPemesanan":
    case "SuratTagihan": {
      const grandTotal = payload.items.reduce(
        (sum, item) => sum + item.qty * item.unitPrice,
        0
      );
      return { grandTotal };
    }

    case "SuratPermintaanPenurunanHarga": {
      const grandTotal = payload.items.reduce(
        (sum, item) => sum + item.qty * item.requestedPrice,
        0
      );
      return { grandTotal };
    }

    case "BeritaAcaraKlarifikasiNegosiasiHarga": {
      const grandTotal = payload.items.reduce(
        (sum, item) => sum + item.qty * item.finalPrice,
        0
      );
      return {
        grandTotal,
        amountWords: grandTotal > 0 ? terbilangRupiah(grandTotal) : "",
      };
    }

    case "Kuitansi": {
      return {
        grandTotal: payload.amount,
        amountWords: terbilangRupiah(payload.amount),
      };
    }

    case "SuratTandaTerima": {
      const grandTotal = payload.items.reduce((sum, item) => sum + item.received, 0);
      const totalPph21 = payload.items.reduce((sum, item) => sum + item.pph21, 0);
      return { grandTotal, totalPph21 };
    }
  }
}

/**
 * Menghitung tenggat kirim otomatis dengan melewati akhir pekan (Sabtu & Minggu):
 * - Surat Persetujuan Pemesanan: +3 hari kerja
 * - Surat Pesanan: +5 hari kerja [inventaris §6.4][seksi 8.2]
 */
export function computeBusinessDeadline(isoDate: string, businessDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return "";
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );
  let added = 0;
  while (added < businessDays) {
    date.setUTCDate(date.getUTCDate() + 1);
    const day = date.getUTCDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

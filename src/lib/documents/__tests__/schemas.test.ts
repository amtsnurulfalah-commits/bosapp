import { describe, expect, it } from "vitest";
import { documentPayloadSchema } from "../schemas";
import { DOCUMENT_LIMITS } from "../limits";

describe("Skema Zod 10 tipe dokumen & batas LIMITS", () => {
  it("menerima payload valid SuratPesanan dan menolak qty/item melebihi LIMITS", () => {
    const ok = documentPayloadSchema.safeParse({
      type: "SuratPesanan",
      date: "2026-05-10",
      supplierName: "CV Maju Jaya",
      supplierAddress: "Jl. Raya 1",
      items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim" }],
    });
    expect(ok.success).toBe(true);

    const qtyTooHigh = documentPayloadSchema.safeParse({
      type: "SuratPesanan",
      date: "2026-05-10",
      supplierName: "CV Maju Jaya",
      items: [
        { name: "Kertas A4", spec: "", qty: DOCUMENT_LIMITS.QTY_MAX + 1, unit: "rim" },
      ],
    });
    expect(qtyTooHigh.success).toBe(false);

    const tooManyItems = documentPayloadSchema.safeParse({
      type: "SuratPesanan",
      date: "2026-05-10",
      supplierName: "CV Maju Jaya",
      items: Array.from({ length: DOCUMENT_LIMITS.ITEMS_MAX + 1 }, (_, i) => ({
        name: `Barang ${i}`,
        spec: "",
        qty: 1,
        unit: "pcs",
      })),
    });
    expect(tooManyItems.success).toBe(false);
  });

  it("menegakkan batas nominal 1..999.999.999 pada Kuitansi dan harga item", () => {
    const validKuitansi = documentPayloadSchema.safeParse({
      type: "Kuitansi",
      date: "2026-05-15",
      bookkeepingDate: "2026-05-15",
      amount: 1_500_000,
      vendorName: "CV Maju Jaya",
      vendorPic: "Budi",
      usage: "Pembelian ATK BOS",
    });
    expect(validKuitansi.success).toBe(true);

    const amountZero = documentPayloadSchema.safeParse({
      type: "Kuitansi",
      date: "2026-05-15",
      bookkeepingDate: "2026-05-15",
      amount: 0,
      vendorName: "CV Maju Jaya",
      vendorPic: "Budi",
      usage: "Pembelian ATK BOS",
    });
    expect(amountZero.success).toBe(false);

    const amountOverMax = documentPayloadSchema.safeParse({
      type: "Kuitansi",
      date: "2026-05-15",
      bookkeepingDate: "2026-05-15",
      amount: DOCUMENT_LIMITS.AMOUNT_MAX + 1,
      vendorName: "CV Maju Jaya",
      vendorPic: "Budi",
      usage: "Pembelian ATK BOS",
    });
    expect(amountOverMax.success).toBe(false);
  });

  it("memvalidasi tipe khusus: BA Serah Terima (kondisi) dan Surat Tanda Terima", () => {
    const badCondition = documentPayloadSchema.safeParse({
      type: "BeritaAcaraSerahTerima",
      date: "2026-05-15",
      supplierName: "CV Maju Jaya",
      supplierPic: "Budi",
      items: [{ name: "Meja", spec: "Kayu", qty: 2, unit: "unit", condition: "Hilang" }],
    });
    expect(badCondition.success).toBe(false);

    const validStt = documentPayloadSchema.safeParse({
      type: "SuratTandaTerima",
      date: "2026-05-15",
      activityName: "Workshop Kurikulum",
      activityMonth: "Mei 2026",
      items: [
        {
          name: "Ahmad",
          position: "Narasumber",
          detail: "Honor 1 hari",
          pph21: 25000,
          received: 475000,
        },
      ],
    });
    expect(validStt.success).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { computeBusinessDeadline, computeDocumentTotals } from "../schemas";

describe("Perhitungan grand total, terbilang, dan tenggat hari kerja", () => {
  it("menghitung grand total untuk SuratPenawaran (qty * unitPrice)", () => {
    const totals = computeDocumentTotals({
      type: "SuratPenawaran",
      date: "2026-05-10",
      supplierName: "CV A",
      supplierAddress: "",
      supplierPic: "Budi",
      refPoNumberManual: "",
      items: [
        { name: "Kertas", spec: "", qty: 5, unit: "rim", unitPrice: 50000 },
        { name: "Tinta", spec: "", qty: 2, unit: "botol", unitPrice: 75000 },
      ],
    });
    expect(totals.grandTotal).toBe(400000);
  });

  it("menghitung grand total SPPH berdasarkan requestedPrice (tawaran madrasah)", () => {
    const totals = computeDocumentTotals({
      type: "SuratPermintaanPenurunanHarga",
      date: "2026-05-10",
      supplierName: "CV A",
      supplierAddress: "",
      supplierPic: "",
      refOfferNumberManual: "",
      items: [
        {
          name: "Kertas",
          spec: "",
          qty: 10,
          unit: "rim",
          unitPrice: 60000,
          requestedPrice: 52000,
        },
      ],
    });
    expect(totals.grandTotal).toBe(520000);
  });

  it("menghasilkan grand total dan terbilang untuk Kuitansi dan BAKNH", () => {
    const kw = computeDocumentTotals({
      type: "Kuitansi",
      date: "2026-05-15",
      bookkeepingDate: "2026-05-15",
      amount: 1250000,
      refPoNumberManual: "",
      vendorName: "CV A",
      vendorLocation: "",
      vendorPic: "Budi",
      proofNo: "",
      activityCode: "",
      usage: "ATK",
    });
    expect(kw.grandTotal).toBe(1250000);
    expect(kw.amountWords).toBe("Satu juta dua ratus lima puluh ribu rupiah");

    const baknh = computeDocumentTotals({
      type: "BeritaAcaraKlarifikasiNegosiasiHarga",
      date: "2026-05-12",
      supplierName: "CV A",
      supplierAddress: "",
      supplierPic: "Budi",
      refPoNumberManual: "",
      refOfferNumberManual: "",
      items: [
        {
          name: "Proyektor",
          spec: "",
          qty: 1,
          unit: "unit",
          initialPrice: 5500000,
          finalPrice: 5000000,
        },
      ],
    });
    expect(baknh.grandTotal).toBe(5000000);
    expect(baknh.amountWords).toBe("Lima juta rupiah");
  });

  it("menghitung tenggat kirim +3 dan +5 hari kerja dengan melewati Sabtu/Minggu", () => {
    // 2026-05-14 adalah Kamis -> +3 hari kerja = Jum(1), Sen(2), Sel(3) = 2026-05-19
    expect(computeBusinessDeadline("2026-05-14", 3)).toBe("2026-05-19");
    // 2026-05-14 adalah Kamis -> +5 hari kerja = Jum(1), Sen(2), Sel(3), Rab(4), Kam(5) = 2026-05-21
    expect(computeBusinessDeadline("2026-05-14", 5)).toBe("2026-05-21");
  });
});

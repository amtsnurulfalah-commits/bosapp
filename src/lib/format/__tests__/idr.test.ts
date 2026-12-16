import { describe, expect, it } from "vitest";
import { floorRupiah, formatRupiah } from "../idr";

describe("formatRupiah & floorRupiah", () => {
  it("membulatkan ke bawah ke rupiah utuh tanpa sen", () => {
    expect(floorRupiah(150000.99)).toBe(150000);
    expect(floorRupiah(2250.5)).toBe(2250);
    expect(floorRupiah(0)).toBe(0);
  });

  it("memformat rupiah tanpa sen dengan pemisah ribuan Indonesia", () => {
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(150000)).toBe("Rp150.000");
    expect(formatRupiah(150000.85)).toBe("Rp150.000");
    expect(formatRupiah(1500000, { withSpace: true })).toBe("Rp 1.500.000");
    expect(formatRupiah(-50000)).toBe("-Rp50.000");
  });

  it("melempar galat untuk angka tidak berhingga", () => {
    expect(() => floorRupiah(Number.NaN)).toThrow();
    expect(() => formatRupiah(Number.POSITIVE_INFINITY)).toThrow();
  });
});

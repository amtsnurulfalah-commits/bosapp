import { describe, expect, it } from "vitest";
import { terbilang, terbilangRupiah } from "../terbilang";

describe("terbilang", () => {
  it("mengubah angka dasar dan belasan dengan benar", () => {
    expect(terbilang(0)).toBe("nol");
    expect(terbilang(1)).toBe("satu");
    expect(terbilang(11)).toBe("sebelas");
    expect(terbilang(19)).toBe("sembilan belas");
    expect(terbilang(42)).toBe("empat puluh dua");
  });

  it("mengubah ratusan dan ribuan dengan bentuk seratus/seribu", () => {
    expect(terbilang(100)).toBe("seratus");
    expect(terbilang(101)).toBe("seratus satu");
    expect(terbilang(1000)).toBe("seribu");
    expect(terbilang(1500)).toBe("seribu lima ratus");
    expect(terbilang(150000)).toBe("seratus lima puluh ribu");
  });

  it("mengubah jutaan hingga miliaran dengan benar", () => {
    expect(terbilang(1_000_000)).toBe("satu juta");
    expect(terbilang(12_345_678)).toBe(
      "dua belas juta tiga ratus empat puluh lima ribu enam ratus tujuh puluh delapan"
    );
    expect(terbilang(1_000_000_000)).toBe("satu miliar");
    expect(terbilang(2_500_000_000)).toBe("dua miliar lima ratus juta");
    expect(terbilang(999_999_999)).toBe(
      "sembilan ratus sembilan puluh sembilan juta sembilan ratus sembilan puluh sembilan ribu sembilan ratus sembilan puluh sembilan"
    );
  });

  it("memformat terbilangRupiah dengan huruf kapital awal", () => {
    expect(terbilangRupiah(250000)).toBe("Dua ratus lima puluh ribu rupiah");
  });
});

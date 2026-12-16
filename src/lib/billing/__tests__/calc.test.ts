import { describe, expect, it } from "vitest";
import {
  calculateBilling,
  computeNewSubscriptionPeriod,
  validateUniqueBalanceUsage,
} from "../calc";

const FEE = { feeFixedIdr: 2500, feePercent: 1.5 };

describe("Rumus perhitungan tagihan §11.5 (calc.ts)", () => {
  it("menghitung paket dengan diskon, saldo topup otomatis, fee dari harga setelah diskon, dan kode unik", () => {
    // Harga 150.000, diskon 10% = 15.000 -> afterDiscount = 135.000
    // Fee = 2.500 + floor(135.000 * 1.5%) = 2.500 + 2.025 = 4.525
    // Saldo topup 50.000 -> sisa = 135.000 + 4.525 - 50.000 = 89.525
    // + kode unik 372 -> total_due = 89.897
    const res = calculateBilling({
      kind: "package",
      basePriceIdr: 150_000,
      renewalDiscountPercent: 10,
      availableTopupBalanceIdr: 50_000,
      useBalance: true,
      paymentMethod: "transfer",
      feeConfig: FEE,
      uniqueCodeIdr: 372,
    });

    expect(res.discountAmountIdr).toBe(15_000);
    expect(res.feeAmountIdr).toBe(4_525);
    expect(res.saldoTopupUsedIdr).toBe(50_000);
    expect(res.uniqueCodeIdr).toBe(372);
    expect(res.totalDueIdr).toBe(89_897);
    expect(res.isFullyCoveredByBalance).toBe(false);
  });

  it("menutup penuh tagihan saat saldo >= harga setelah diskon + fee (total_due=0, tanpa kode unik)", () => {
    const res = calculateBilling({
      kind: "package",
      basePriceIdr: 150_000,
      renewalDiscountPercent: 0,
      availableTopupBalanceIdr: 200_000,
      useBalance: true,
      feeConfig: FEE,
      uniqueCodeIdr: 999,
    });

    expect(res.isFullyCoveredByBalance).toBe(true);
    expect(res.totalDueIdr).toBe(0);
    expect(res.uniqueCodeIdr).toBe(0);
    expect(res.saldoTopupUsedIdr).toBe(150_000 + 2_500 + 2_250);
  });

  it("aturan fee topup: transfer bebas fee, QRIS <=500rb bebas fee, QRIS >500rb kena fee", () => {
    const tf = calculateBilling({
      kind: "topup",
      basePriceIdr: 1_000_000,
      paymentMethod: "transfer",
      feeConfig: FEE,
      uniqueCodeIdr: 250,
    });
    expect(tf.feeAmountIdr).toBe(0);
    expect(tf.totalDueIdr).toBe(1_000_250);

    const qrisSmall = calculateBilling({
      kind: "topup",
      basePriceIdr: 500_000,
      paymentMethod: "qris",
      feeConfig: FEE,
      uniqueCodeIdr: 250,
    });
    expect(qrisSmall.feeAmountIdr).toBe(0);

    const qrisLarge = calculateBilling({
      kind: "topup",
      basePriceIdr: 600_000,
      paymentMethod: "qris",
      feeConfig: FEE,
      uniqueCodeIdr: 250,
    });
    // 2500 + floor(600000 * 1.5%) = 2500 + 9000 = 11500
    expect(qrisLarge.feeAmountIdr).toBe(11_500);
    expect(qrisLarge.totalDueIdr).toBe(611_750);
  });

  it("menegakkan batas saldo kode unik min Rp5.000 dan maks 25%", () => {
    expect(validateUniqueBalanceUsage(0, 10_000).valid).toBe(true);
    expect(validateUniqueBalanceUsage(4_000, 40_000).valid).toBe(false);
    expect(validateUniqueBalanceUsage(10_000, 40_000).valid).toBe(true);
    expect(validateUniqueBalanceUsage(10_001, 40_000).valid).toBe(false);
  });

  it("menumpuk period_end dari akhir periode aktif saat perpanjangan, atau dari tanggal verifikasi saat kadaluarsa", () => {
    const now = new Date("2026-06-10T00:00:00.000Z");
    const activeEnd = new Date("2026-06-25T00:00:00.000Z");
    const expiredEnd = new Date("2026-05-01T00:00:00.000Z");

    const renewed = computeNewSubscriptionPeriod(activeEnd, now, {
      durationUnit: "month",
      durationValue: 1,
    });
    expect(renewed.periodEnd.toISOString()).toBe("2026-07-25T00:00:00.000Z");

    const reactivated = computeNewSubscriptionPeriod(expiredEnd, now, {
      durationUnit: "month",
      durationValue: 1,
    });
    expect(reactivated.periodEnd.toISOString()).toBe("2026-07-10T00:00:00.000Z");
  });
});

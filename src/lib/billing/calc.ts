import { floorRupiah } from "@/lib/format/idr";

function addDurationPure(
  baseDate: Date,
  plan: { durationUnit: "day" | "month"; durationValue: number }
): Date {
  const result = new Date(baseDate.getTime());
  if (plan.durationUnit === "day") {
    result.setDate(result.getDate() + plan.durationValue);
  } else {
    result.setMonth(result.getMonth() + plan.durationValue);
  }
  return result;
}

export const TOPUP_MIN_IDR = 10_000;
export const TOPUP_MAX_IDR = 2_000_000;
export const TOPUP_QRIS_FEE_THRESHOLD_IDR = 500_000;
export const UNIQUE_BALANCE_MIN_USE_IDR = 5_000;
export const UNIQUE_BALANCE_MAX_RATIO = 0.25;

export interface FeeConfig {
  feeFixedIdr: number;
  feePercent: number;
}

export interface BillingCalcInput {
  kind: "package" | "topup" | "quota_addon";
  basePriceIdr: number;
  renewalDiscountPercent?: number;
  availableTopupBalanceIdr?: number;
  availableUniqueBalanceIdr?: number;
  useBalance?: boolean;
  requestedUniqueBalanceIdr?: number;
  paymentMethod?: "transfer" | "qris" | null;
  feeConfig: FeeConfig;
  uniqueCodeIdr?: number;
}

export interface BillingCalcResult {
  basePriceIdr: number;
  discountAmountIdr: number;
  afterDiscountIdr: number;
  feeAmountIdr: number;
  saldoTopupUsedIdr: number;
  saldoUniqueUsedIdr: number;
  totalSaldoUsedIdr: number;
  uniqueCodeIdr: number;
  totalDueIdr: number;
  isFullyCoveredByBalance: boolean;
}

export function validateUniqueBalanceUsage(
  requestedIdr: number,
  availableUniqueIdr: number
): { valid: boolean; maxAllowedIdr: number; message?: string } {
  const maxAllowedIdr = floorRupiah(availableUniqueIdr * UNIQUE_BALANCE_MAX_RATIO);
  if (requestedIdr === 0) {
    return { valid: true, maxAllowedIdr };
  }
  if (requestedIdr < UNIQUE_BALANCE_MIN_USE_IDR) {
    return {
      valid: false,
      maxAllowedIdr,
      message: `Pemakaian saldo kode unik minimal Rp${UNIQUE_BALANCE_MIN_USE_IDR.toLocaleString("id-ID")}.`,
    };
  }
  if (requestedIdr > maxAllowedIdr) {
    return {
      valid: false,
      maxAllowedIdr,
      message: `Pemakaian saldo kode unik maksimal 25% dari saldo tersedia (maks Rp${maxAllowedIdr.toLocaleString("id-ID")}).`,
    };
  }
  return { valid: true, maxAllowedIdr };
}

/**
 * Menghitung tagihan sesuai urutan baku §11.5 [F30][F31][F33][F34][F35]:
 * 1. harga
 * 2. diskon = floor(harga * renewal_discount_percent / 100)
 * 3. fee = fee_fixed_idr + floor(afterDiscount * fee_percent / 100)
 *    - paket & add-on: SELALU kena fee global
 *    - topup: kena fee HANYA bila metode QRIS dan nominal > Rp500.000
 * 4. saldo (hanya paket & add-on): topup dipakai otomatis lebih dulu, lalu kode unik opsional
 * 5. bila saldo menutup seluruh (afterDiscount + fee) -> total_due = 0, tanpa kode unik/metode/bukti
 * 6. selain itu -> total_due = afterDiscount - saldo + fee + kode_unik
 */
export function calculateBilling(input: BillingCalcInput): BillingCalcResult {
  const basePriceIdr = floorRupiah(Math.max(0, input.basePriceIdr));

  if (input.kind === "topup") {
    const applyFee =
      input.paymentMethod === "qris" &&
      basePriceIdr > TOPUP_QRIS_FEE_THRESHOLD_IDR;
    const feeAmountIdr = applyFee
      ? floorRupiah(input.feeConfig.feeFixedIdr) +
        floorRupiah((basePriceIdr * input.feeConfig.feePercent) / 100)
      : 0;
    const uniqueCodeIdr = floorRupiah(Math.max(0, input.uniqueCodeIdr ?? 0));
    const totalDueIdr = basePriceIdr + feeAmountIdr + uniqueCodeIdr;

    return {
      basePriceIdr,
      discountAmountIdr: 0,
      afterDiscountIdr: basePriceIdr,
      feeAmountIdr,
      saldoTopupUsedIdr: 0,
      saldoUniqueUsedIdr: 0,
      totalSaldoUsedIdr: 0,
      uniqueCodeIdr,
      totalDueIdr,
      isFullyCoveredByBalance: false,
    };
  }

  // Paket & add-on kuota
  const discountPercent =
    input.kind === "package" ? Math.max(0, input.renewalDiscountPercent ?? 0) : 0;
  const discountAmountIdr = floorRupiah((basePriceIdr * discountPercent) / 100);
  const afterDiscountIdr = Math.max(0, basePriceIdr - discountAmountIdr);

  // Fee dihitung dari harga setelah diskon, bukan sisa tagihan [F35]
  const feeAmountIdr =
    floorRupiah(input.feeConfig.feeFixedIdr) +
    floorRupiah((afterDiscountIdr * input.feeConfig.feePercent) / 100);

  const grossBeforeSaldo = afterDiscountIdr + feeAmountIdr;

  let saldoTopupUsedIdr = 0;
  let saldoUniqueUsedIdr = 0;

  if (input.useBalance) {
    const availTopup = floorRupiah(Math.max(0, input.availableTopupBalanceIdr ?? 0));
    saldoTopupUsedIdr = Math.min(availTopup, grossBeforeSaldo);

    const remainingAfterTopup = Math.max(0, grossBeforeSaldo - saldoTopupUsedIdr);
    const reqUnique = floorRupiah(Math.max(0, input.requestedUniqueBalanceIdr ?? 0));
    const availUnique = floorRupiah(Math.max(0, input.availableUniqueBalanceIdr ?? 0));
    const uniqueCheck = validateUniqueBalanceUsage(reqUnique, availUnique);
    if (uniqueCheck.valid && reqUnique > 0 && remainingAfterTopup > 0) {
      saldoUniqueUsedIdr = Math.min(reqUnique, remainingAfterTopup);
    }
  }

  const totalSaldoUsedIdr = saldoTopupUsedIdr + saldoUniqueUsedIdr;
  const remainingBeforeUnique = Math.max(0, grossBeforeSaldo - totalSaldoUsedIdr);
  const isFullyCoveredByBalance = remainingBeforeUnique === 0;

  const uniqueCodeIdr = isFullyCoveredByBalance
    ? 0
    : floorRupiah(Math.max(0, input.uniqueCodeIdr ?? 0));
  const totalDueIdr = isFullyCoveredByBalance
    ? 0
    : remainingBeforeUnique + uniqueCodeIdr;

  return {
    basePriceIdr,
    discountAmountIdr,
    afterDiscountIdr,
    feeAmountIdr,
    saldoTopupUsedIdr,
    saldoUniqueUsedIdr,
    totalSaldoUsedIdr,
    uniqueCodeIdr,
    totalDueIdr,
    isFullyCoveredByBalance,
  };
}

/**
 * Menghitung periode baru saat aktivasi/perpanjangan langganan §10.4 [F39]:
 * - Bila tenant masih memiliki langganan aktif (period_end > now): bertumpuk dari period_end lama.
 * - Bila sudah kadaluarsa: mulai dari tanggal verifikasi (now).
 */
export function computeNewSubscriptionPeriod(
  currentActivePeriodEnd: Date | null,
  verifiedAt: Date,
  plan: { durationUnit: "day" | "month"; durationValue: number }
): { periodStart: Date; periodEnd: Date } {
  const baseStart =
    currentActivePeriodEnd && currentActivePeriodEnd.getTime() > verifiedAt.getTime()
      ? currentActivePeriodEnd
      : verifiedAt;
  const periodEnd = addDurationPure(baseStart, plan);
  return {
    periodStart: verifiedAt,
    periodEnd,
  };
}

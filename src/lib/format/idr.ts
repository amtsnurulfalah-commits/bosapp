/**
 * Pembulatan rupiah utuh ke bawah (tanpa sen) sesuai §11.5 [F35].
 */
export function floorRupiah(amount: number): number {
  if (!Number.isFinite(amount)) {
    throw new Error("Nominal Rupiah harus berupa angka berhingga.");
  }
  return Math.floor(amount);
}

/**
 * Memformat angka ke tampilan Rupiah Indonesia tanpa sen (contoh: "Rp150.000").
 */
export function formatRupiah(
  amount: number,
  options?: { withSpace?: boolean }
): string {
  const whole = floorRupiah(amount);
  const isNegative = whole < 0;
  const abs = Math.abs(whole);
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(abs);
  const prefix = options?.withSpace ? "Rp " : "Rp";
  return isNegative ? `-${prefix}${formatted}` : `${prefix}${formatted}`;
}

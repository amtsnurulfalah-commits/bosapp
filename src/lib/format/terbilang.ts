const SATUAN = [
  "",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
  "sepuluh",
  "sebelas",
];

function convertChunk(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${SATUAN[n - 10]} belas`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    return rem === 0 ? `${SATUAN[tens]} puluh` : `${SATUAN[tens]} puluh ${convertChunk(rem)}`;
  }
  if (n < 200) {
    const rem = n - 100;
    return rem === 0 ? "seratus" : `seratus ${convertChunk(rem)}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0
      ? `${SATUAN[hundreds]} ratus`
      : `${SATUAN[hundreds]} ratus ${convertChunk(rem)}`;
  }
  if (n < 2000) {
    const rem = n - 1000;
    return rem === 0 ? "seribu" : `seribu ${convertChunk(rem)}`;
  }
  if (n < 1_000_000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    return rem === 0
      ? `${convertChunk(thousands)} ribu`
      : `${convertChunk(thousands)} ribu ${convertChunk(rem)}`;
  }
  if (n < 1_000_000_000) {
    const millions = Math.floor(n / 1_000_000);
    const rem = n % 1_000_000;
    return rem === 0
      ? `${convertChunk(millions)} juta`
      : `${convertChunk(millions)} juta ${convertChunk(rem)}`;
  }
  if (n < 1_000_000_000_000) {
    const billions = Math.floor(n / 1_000_000_000);
    const rem = n % 1_000_000_000;
    return rem === 0
      ? `${convertChunk(billions)} miliar`
      : `${convertChunk(billions)} miliar ${convertChunk(rem)}`;
  }
  throw new Error("Angka melebihi batas terbilang (maksimal < 1 triliun).");
}

/**
 * Mengubah bilangan bulat non-negatif (hingga miliar) menjadi teks Bahasa Indonesia.
 */
export function terbilang(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new Error("Nominal terbilang harus berupa angka berhingga.");
  }
  const n = Math.floor(amount);
  if (n < 0) {
    return `minus ${terbilang(Math.abs(n))}`;
  }
  if (n === 0) return "nol";
  return convertChunk(n).replace(/\s+/g, " ").trim();
}

export function terbilangRupiah(amount: number): string {
  const words = terbilang(amount);
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} rupiah`;
}

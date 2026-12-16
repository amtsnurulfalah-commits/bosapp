const DEFAULT_TIMEZONE = "Asia/Jakarta";

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
] as const;

function parseDateInput(input: Date | string): Date {
  if (input instanceof Date) return input;
  // Format tanggal ISO murni YYYY-MM-DD diperlakukan sebagai tanggal kalender tanpa pergeseran UTC
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  }
  return new Date(input);
}

function getDatePartsInTz(
  input: Date | string,
  timezone: string = DEFAULT_TIMEZONE
): { year: number; month: number; day: number } {
  const date = parseDateInput(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Tanggal tidak valid: ${String(input)}`);
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone || DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  return { year, month, day };
}

/**
 * Memformat tanggal ke Bahasa Indonesia ("16 Desember 2026") dengan menghormati zona waktu tenant [C12].
 */
export function formatDateID(
  input: Date | string,
  timezone: string = DEFAULT_TIMEZONE
): string {
  const { year, month, day } = getDatePartsInTz(input, timezone);
  const monthName = MONTHS_ID[month - 1];
  return `${day} ${monthName} ${year}`;
}

export function getTenantYear(
  input: Date | string = new Date(),
  timezone: string = DEFAULT_TIMEZONE
): number {
  return getDatePartsInTz(input, timezone).year;
}

export function getTenantMonthRoman(
  input: Date | string = new Date(),
  timezone: string = DEFAULT_TIMEZONE
): string {
  const { month } = getDatePartsInTz(input, timezone);
  return ROMAN_MONTHS[month - 1];
}

import type { KopLine } from "@/lib/db/repositories/tenant";
import { DOCUMENT_TYPE_META, type DocumentType } from "@/lib/documents/types";
import { getTenantMonthRoman, getTenantYear } from "@/lib/format/date";

/**
 * Menurunkan kode sekolah `{schoolId}` dari Nama Singkat (≤ 20 karakter alfanumerik).
 * Contoh: "MTs Nurul Falah" -> "MTsNF" [seksi 7][inventaris §7].
 */
export function deriveSchoolCode(shortName: string): string {
  const words = shortName
    .trim()
    .split(/[\s\-_/.,()]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);

  if (words.length === 0) return "SCH";

  const pieces = words.map((word) => {
    if (/^\d+$/.test(word)) {
      return word;
    }
    const upperCount = (word.match(/[A-Z]/g) ?? []).length;
    if (upperCount >= 2 && word.length <= 6) {
      return word;
    }
    if (upperCount >= 1) {
      return (word.match(/[A-Z0-9]/g) ?? []).join("");
    }
    return word[0].toUpperCase();
  });

  const combined = pieces.join("").replace(/[^a-zA-Z0-9]/g, "").slice(0, 20);
  return combined || "SCH";
}

export const DEFAULT_KOP_LINES: KopLine[] = [
  { text: "", fontSize: 13, bold: true, italic: false },
  { text: "", fontSize: 16, bold: true, italic: false },
  { text: "", fontSize: 11, bold: false, italic: false },
  { text: "", fontSize: 10, bold: false, italic: true },
  { text: "", fontSize: 10, bold: false, italic: false },
];

export function normalizeKopLines(raw: KopLine[] | undefined | null): KopLine[] {
  const source = Array.isArray(raw) ? raw : [];
  return DEFAULT_KOP_LINES.map((def, idx) => {
    const item = source[idx];
    if (!item) return { ...def };
    return {
      text: typeof item.text === "string" ? item.text : def.text,
      fontSize:
        typeof item.fontSize === "number" && item.fontSize >= 8 && item.fontSize <= 36
          ? item.fontSize
          : def.fontSize,
      bold: Boolean(item.bold),
      italic: Boolean(item.italic),
    };
  });
}

export function getDefaultNumberTemplate(docType: DocumentType): string {
  const meta = DOCUMENT_TYPE_META[docType];
  return meta.isVendorDoc
    ? "{seq}/{docCode}/{monthRoman}/{year}"
    : "422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}";
}

export function previewDocumentNumber(
  template: string,
  docType: DocumentType,
  schoolCode: string,
  date: Date = new Date(),
  timezone: string = "Asia/Jakarta",
  seq: number = 1
): string {
  const meta = DOCUMENT_TYPE_META[docType];
  const seqStr = String(seq).padStart(3, "0");
  const monthRoman = getTenantMonthRoman(date, timezone);
  const yearStr = String(getTenantYear(date, timezone));

  return template
    .replaceAll("{seq}", seqStr)
    .replaceAll("{docCode}", meta.code)
    .replaceAll("{schoolId}", schoolCode || "SCH")
    .replaceAll("{monthRoman}", monthRoman)
    .replaceAll("{year}", yearStr);
}

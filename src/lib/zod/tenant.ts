import { z } from "zod";
import { TYPE_ORDER } from "@/lib/documents/types";

export const TENANT_LIMITS = {
  NPSN_LENGTH: 8,
  NAME_MIN: 1,
  NAME_MAX: 120,
  SHORT_NAME_MIN: 1,
  SHORT_NAME_MAX: 120,
  PERSON_NAME_MAX: 120,
  ADDRESS_MAX: 400,
  NSM_MAX: 12,
  KOP_LINE_MAX: 200,
  KOP_FONT_MIN: 8,
  KOP_FONT_MAX: 36,
  KOP_LINES_COUNT: 5,
  TEMPLATE_MIN: 1,
  TEMPLATE_MAX: 120,
} as const;

export const ALLOWED_NUMBER_PLACEHOLDERS = [
  "{seq}",
  "{docCode}",
  "{schoolId}",
  "{monthRoman}",
  "{year}",
] as const;

export const COMMON_TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta (UTC+7)" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar (UTC+8)" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura (UTC+9)" },
] as const;

export function isValidNumberTemplate(template: string): boolean {
  const trimmed = template.trim();
  if (trimmed.length < TENANT_LIMITS.TEMPLATE_MIN || trimmed.length > TENANT_LIMITS.TEMPLATE_MAX) {
    return false;
  }
  const tokens = trimmed.match(/\{[^}]*\}/g) ?? [];
  const allowed = new Set<string>(ALLOWED_NUMBER_PLACEHOLDERS);
  for (const token of tokens) {
    if (!allowed.has(token)) return false;
  }
  // Tolak kurung kurawal tak berpasangan
  const withoutValidTokens = trimmed.replace(/\{[^}]*\}/g, "");
  if (withoutValidTokens.includes("{") || withoutValidTokens.includes("}")) {
    return false;
  }
  return true;
}

export const tenantProfileBaseSchema = z.object({
  institutionType: z.enum(["school", "madrasah"], {
    message: "Pilih tipe satuan pendidikan (Sekolah atau Madrasah).",
  }),
  name: z
    .string()
    .trim()
    .min(TENANT_LIMITS.NAME_MIN, "Nama satuan pendidikan wajib diisi.")
    .max(TENANT_LIMITS.NAME_MAX, `Nama maksimal ${TENANT_LIMITS.NAME_MAX} karakter.`),
  shortName: z
    .string()
    .trim()
    .min(TENANT_LIMITS.SHORT_NAME_MIN, "Nama singkat wajib diisi.")
    .max(
      TENANT_LIMITS.SHORT_NAME_MAX,
      `Nama singkat maksimal ${TENANT_LIMITS.SHORT_NAME_MAX} karakter.`
    ),
  npsn: z
    .string()
    .trim()
    .regex(/^\d{8}$/, "NPSN harus terdiri dari tepat 8 digit angka."),
  nsm: z
    .string()
    .trim()
    .regex(
      /^\d{0,12}$/,
      `NSM hanya boleh berisi maksimal ${TENANT_LIMITS.NSM_MAX} digit angka.`
    )
    .optional()
    .default(""),
  headName: z
    .string()
    .trim()
    .max(
      TENANT_LIMITS.PERSON_NAME_MAX,
      `Nama kepala sekolah/madrasah maksimal ${TENANT_LIMITS.PERSON_NAME_MAX} karakter.`
    )
    .optional()
    .default(""),
  treasurerName: z
    .string()
    .trim()
    .max(
      TENANT_LIMITS.PERSON_NAME_MAX,
      `Nama bendahara maksimal ${TENANT_LIMITS.PERSON_NAME_MAX} karakter.`
    )
    .optional()
    .default(""),
  address: z
    .string()
    .trim()
    .max(TENANT_LIMITS.ADDRESS_MAX, `Alamat maksimal ${TENANT_LIMITS.ADDRESS_MAX} karakter.`)
    .optional()
    .default(""),
  timezone: z
    .string()
    .trim()
    .min(1, "Zona waktu wajib dipilih.")
    .default("Asia/Jakarta"),
});

export const registerTenantSchema = tenantProfileBaseSchema
  .extend({
    legalAccepted: z.literal(true, {
      errorMap: () => ({
        message:
          "Anda wajib menyetujui Syarat & Ketentuan, Kebijakan Privasi, dan Keamanan Data BOSAPP terlebih dahulu.",
      }),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.institutionType === "madrasah" && data.nsm.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["nsm"],
        message: "NSM wajib diisi untuk Madrasah.",
      });
    }
  });

export const updateTenantProfileSchema = tenantProfileBaseSchema.superRefine((data, ctx) => {
  if (data.institutionType === "madrasah" && data.nsm.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["nsm"],
      message: "NSM wajib diisi untuk Madrasah.",
    });
  }
  if (data.headName.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["headName"],
      message: "Nama kepala sekolah/madrasah wajib diisi.",
    });
  }
  if (data.treasurerName.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["treasurerName"],
      message: "Nama bendahara wajib diisi.",
    });
  }
  if (data.address.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["address"],
      message: "Alamat satuan pendidikan wajib diisi.",
    });
  }
});

export const kopLineSchema = z.object({
  text: z
    .string()
    .max(TENANT_LIMITS.KOP_LINE_MAX, `Teks KOP maksimal ${TENANT_LIMITS.KOP_LINE_MAX} karakter.`),
  fontSize: z
    .number()
    .int("Ukuran font harus bilangan bulat.")
    .min(TENANT_LIMITS.KOP_FONT_MIN, `Ukuran font minimal ${TENANT_LIMITS.KOP_FONT_MIN} pt.`)
    .max(TENANT_LIMITS.KOP_FONT_MAX, `Ukuran font maksimal ${TENANT_LIMITS.KOP_FONT_MAX} pt.`),
  bold: z.boolean(),
  italic: z.boolean(),
});

export const updateKopSchema = z.object({
  logoCount: z.union([z.literal(1), z.literal(2)]),
  kopLines: z.array(kopLineSchema).length(TENANT_LIMITS.KOP_LINES_COUNT),
});

export const numberTemplateEntrySchema = z.object({
  docType: z.enum(TYPE_ORDER),
  template: z
    .string()
    .trim()
    .min(TENANT_LIMITS.TEMPLATE_MIN, "Template penomoran wajib diisi.")
    .max(
      TENANT_LIMITS.TEMPLATE_MAX,
      `Template maksimal ${TENANT_LIMITS.TEMPLATE_MAX} karakter.`
    )
    .refine(isValidNumberTemplate, {
      message:
        "Template hanya boleh memakai placeholder {seq}, {docCode}, {schoolId}, {monthRoman}, {year}.",
    }),
});

export const updateNumberingTemplatesSchema = z.object({
  templates: z.array(numberTemplateEntrySchema).min(1),
});

export type RegisterTenantInput = z.infer<typeof registerTenantSchema>;
export type UpdateTenantProfileInput = z.infer<typeof updateTenantProfileSchema>;
export type UpdateKopInput = z.infer<typeof updateKopSchema>;
export type UpdateNumberingTemplatesInput = z.infer<typeof updateNumberingTemplatesSchema>;

export function zodToFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

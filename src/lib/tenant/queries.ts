import { withTenantTx } from "@/lib/db/tenant";
import { withPlatformTx } from "@/lib/db/platform";
import {
  getTenantSchool,
  listSchoolNumberTemplates,
  type KopLine,
  type NumberTemplateRecord,
  type TenantSchoolRecord,
} from "@/lib/db/repositories/tenant";
import { DOCUMENT_TYPE_META, TYPE_ORDER, type DocumentType } from "@/lib/documents/types";
import { getTenantMonthRoman, getTenantYear } from "@/lib/format/date";
import {
  updateKopSchema,
  updateNumberingTemplatesSchema,
  updateTenantProfileSchema,
  zodToFieldErrors,
  type UpdateKopInput,
  type UpdateNumberingTemplatesInput,
  type UpdateTenantProfileInput,
} from "@/lib/zod/tenant";
import {
  deriveSchoolCode,
  isProfileCompleteFields,
  mapSchoolUniqueConstraintError,
} from "./register";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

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

export interface TenantSettingsBundle {
  school: TenantSchoolRecord;
  templates: Record<DocumentType, string>;
}

export async function getTenantSettingsBundle(
  userId: string,
  schoolId: string
): Promise<TenantSettingsBundle | null> {
  const [school, rows] = await Promise.all([
    getTenantSchool(userId, schoolId),
    listSchoolNumberTemplates(userId, schoolId),
  ]);

  if (!school) return null;

  const rowMap = new Map<string, string>(rows.map((r: NumberTemplateRecord) => [r.docType, r.template]));
  const templates = {} as Record<DocumentType, string>;
  for (const docType of TYPE_ORDER) {
    templates[docType] = rowMap.get(docType) || getDefaultNumberTemplate(docType);
  }

  return {
    school: {
      ...school,
      kopLines: normalizeKopLines(school.kopLines),
    },
    templates,
  };
}

export async function updateTenantProfile(
  userId: string,
  schoolId: string,
  rawInput: UpdateTenantProfileInput
): Promise<ActionResult<{ schoolCode: string; profileCompleted: boolean }>> {
  const parsed = updateTenantProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali data profil satuan pendidikan.",
      zodToFieldErrors(parsed.error)
    );
  }

  const input = parsed.data;
  const nsmValue = input.institutionType === "madrasah" ? input.nsm.trim() : null;
  const schoolCode = deriveSchoolCode(input.shortName);
  const profileCompleted = isProfileCompleteFields({ ...input, nsm: nsmValue });

  // Cek keunikan lintas platform (kecuali sekolah ini sendiri)
  const dupErrors = await withPlatformTx(async (tx) => {
    const errs: Record<string, string> = {};
    const { rows: dupNpsn } = await tx.query<{ id: string }>(
      ["schools"],
      `select id from schools where npsn = $1 and id <> $2 limit 1`,
      [input.npsn, schoolId]
    );
    if (dupNpsn.length > 0) {
      errs.npsn = "NPSN ini sudah terdaftar oleh satuan pendidikan lain.";
    }

    if (nsmValue) {
      const { rows: dupNsm } = await tx.query<{ id: string }>(
        ["schools"],
        `select id from schools where nsm = $1 and id <> $2 limit 1`,
        [nsmValue, schoolId]
      );
      if (dupNsm.length > 0) {
        errs.nsm = "NSM ini sudah terdaftar oleh madrasah lain.";
      }
    }

    const { rows: dupName } = await tx.query<{ id: string }>(
      ["schools"],
      `select id from schools where lower(name) = lower($1) and id <> $2 limit 1`,
      [input.name, schoolId]
    );
    if (dupName.length > 0) {
      errs.name = "Nama satuan pendidikan ini sudah terdaftar.";
    }

    const { rows: dupShort } = await tx.query<{ id: string }>(
      ["schools"],
      `select id from schools where lower(short_name) = lower($1) and id <> $2 limit 1`,
      [input.shortName, schoolId]
    );
    if (dupShort.length > 0) {
      errs.shortName = "Nama singkat ini sudah digunakan satuan pendidikan lain.";
    }

    return errs;
  });

  if (Object.keys(dupErrors).length > 0) {
    return errResult(
      "VALIDATION",
      "Beberapa identitas sudah digunakan satuan pendidikan lain.",
      dupErrors
    );
  }

  try {
    await withTenantTx(userId, async (client) => {
      await client.query(
        `update schools
         set
           institution_type = $1,
           name = $2,
           short_name = $3,
           school_code = $4,
           npsn = $5,
           nsm = $6,
           head_name = $7,
           treasurer_name = $8,
           address = $9,
           timezone = $10,
           profile_completed = $11,
           updated_at = now()
         where id = $12`,
        [
          input.institutionType,
          input.name,
          input.shortName,
          schoolCode,
          input.npsn,
          nsmValue,
          input.headName,
          input.treasurerName,
          input.address,
          input.timezone || "Asia/Jakarta",
          profileCompleted,
          schoolId,
        ]
      );
    });

    return okResult({ schoolCode, profileCompleted });
  } catch (error) {
    const errObj = error as { code?: string; constraint?: string; message?: string };
    if (errObj.code === "23505") {
      const mapped = mapSchoolUniqueConstraintError(errObj.constraint);
      if (mapped) {
        return errResult("VALIDATION", mapped.message, { [mapped.field]: mapped.message });
      }
    }
    return errResult("UNKNOWN", errObj.message || "Gagal menyimpan profil sekolah.");
  }
}

export async function updateTenantKop(
  userId: string,
  schoolId: string,
  rawInput: UpdateKopInput
): Promise<ActionResult<{ saved: true }>> {
  const parsed = updateKopSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali pengaturan KOP surat.",
      zodToFieldErrors(parsed.error)
    );
  }

  await withTenantTx(userId, async (client) => {
    await client.query(
      `update schools
       set logo_count = $1, kop_lines = $2::jsonb, updated_at = now()
       where id = $3`,
      [parsed.data.logoCount, JSON.stringify(parsed.data.kopLines), schoolId]
    );
  });

  return okResult({ saved: true });
}

export async function updateTenantLogoPath(
  userId: string,
  schoolId: string,
  side: "left" | "right",
  path: string | null
): Promise<void> {
  const col = side === "left" ? "logo_left_path" : "logo_right_path";
  await withTenantTx(userId, async (client) => {
    await client.query(
      `update schools set ${col} = $1, updated_at = now() where id = $2`,
      [path, schoolId]
    );
  });
}

export async function updateTenantNumberTemplates(
  userId: string,
  schoolId: string,
  rawInput: UpdateNumberingTemplatesInput
): Promise<ActionResult<{ saved: true }>> {
  const parsed = updateNumberingTemplatesSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Template penomoran mengandung format yang tidak valid.",
      zodToFieldErrors(parsed.error)
    );
  }

  await withTenantTx(userId, async (client) => {
    for (const entry of parsed.data.templates) {
      await client.query(
        `insert into school_number_templates (school_id, doc_type, template)
         values ($1, $2, $3)
         on conflict (school_id, doc_type) do update set template = excluded.template`,
        [schoolId, entry.docType, entry.template]
      );
    }
  });

  return okResult({ saved: true });
}

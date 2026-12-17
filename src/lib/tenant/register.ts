import { assertNotPlatformEmailForTenant } from "@/lib/auth";
import { withPlatformTx } from "@/lib/db/platform";
import { sendLoggedEmail } from "@/lib/email/send";
import { buildWelcomeEmail } from "@/lib/email/templates/welcome";
import { CURRENT_LEGAL_VERSION } from "@/lib/legal-platform";
import { addPlanDuration } from "@/lib/plans";
import { registerTenantSchema, zodToFieldErrors, type RegisterTenantInput } from "@/lib/zod/tenant";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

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
    // Angka murni (mis. "1", "01") tetap utuh
    if (/^\d+$/.test(word)) {
      return word;
    }
    const upperCount = (word.match(/[A-Z]/g) ?? []).length;
    // Singkatan seperti "MTs", "SMPN", "SDN", "MAN", "MIN" dipertahankan
    if (upperCount >= 2 && word.length <= 6) {
      return word;
    }
    // Kata campuran huruf besar/kecil dengan 1 huruf besar di awal (mis. "Nurul" -> "N")
    if (upperCount >= 1) {
      return (word.match(/[A-Z0-9]/g) ?? []).join("");
    }
    // Kata huruf kecil semua -> ambil huruf pertama sebagai kapital
    return word[0].toUpperCase();
  });

  const combined = pieces.join("").replace(/[^a-zA-Z0-9]/g, "").slice(0, 20);
  return combined || "SCH";
}

export interface UniqueConstraintMapping {
  field: "npsn" | "nsm" | "name" | "shortName";
  message: string;
}

const SCHOOL_UNIQUE_MAP: Record<string, UniqueConstraintMapping> = {
  schools_npsn_uk: {
    field: "npsn",
    message: "NPSN ini sudah terdaftar oleh satuan pendidikan lain.",
  },
  schools_nsm_uk: {
    field: "nsm",
    message: "NSM ini sudah terdaftar oleh madrasah lain.",
  },
  schools_name_uk: {
    field: "name",
    message: "Nama satuan pendidikan ini sudah terdaftar.",
  },
  schools_short_uk: {
    field: "shortName",
    message: "Nama singkat ini sudah digunakan satuan pendidikan lain.",
  },
};

export function mapSchoolUniqueConstraintError(
  constraintName: string | undefined
): UniqueConstraintMapping | null {
  if (!constraintName) return null;
  return SCHOOL_UNIQUE_MAP[constraintName] ?? null;
}

export function isProfileCompleteFields(input: {
  institutionType: "school" | "madrasah";
  name: string;
  shortName: string;
  npsn: string;
  nsm?: string | null;
  headName?: string | null;
  treasurerName?: string | null;
  address?: string | null;
}): boolean {
  const baseOk =
    input.name.trim().length > 0 &&
    input.shortName.trim().length > 0 &&
    /^\d{8}$/.test(input.npsn.trim()) &&
    Boolean(input.headName && input.headName.trim().length > 0) &&
    Boolean(input.treasurerName && input.treasurerName.trim().length > 0) &&
    Boolean(input.address && input.address.trim().length > 0);

  if (!baseOk) return false;
  if (input.institutionType === "madrasah") {
    return Boolean(input.nsm && input.nsm.trim().length > 0);
  }
  return true;
}

export interface RegisterTenantResult {
  schoolId: string;
  schoolCode: string;
  trialEndsAtIso: string;
}

/**
 * Mendaftarkan tenant baru secara mandiri:
 * - Menolak email Super Admin & pengguna yang sudah tergabung di tenant mana pun [A3].
 * - Memvalidasi keunikan NPSN/NSM/Nama/Nama Singkat lintas platform [C10].
 * - Membuat `schools` (status `trial`, `trial_used = true`), `memberships` (`school_admin`),
 *   `subscriptions` (`source = 'trial'`), dan baris antrean `email_logs` (`welcome`) [E25][I46].
 */
export async function registerTenant(
  userId: string,
  userEmail: string,
  rawInput: RegisterTenantInput
): Promise<ActionResult<RegisterTenantResult>> {
  try {
    assertNotPlatformEmailForTenant(userEmail);
  } catch (err) {
    return errResult(
      "FORBIDDEN",
      err instanceof Error ? err.message : "Email platform tidak boleh mendaftar tenant."
    );
  }

  const parsed = registerTenantSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali isian formulir pendaftaran.",
      zodToFieldErrors(parsed.error)
    );
  }

  const input = parsed.data;
  const nsmValue = input.institutionType === "madrasah" ? input.nsm.trim() : null;
  const schoolCode = deriveSchoolCode(input.shortName);
  const profileCompleted = isProfileCompleteFields({
    ...input,
    nsm: nsmValue,
  });

  try {
    const result = await withPlatformTx(async (tx) => {
      // 1. Cek apakah pengguna sudah menjadi anggota tenant mana pun
      const { rows: existingMember } = await tx.query<{ school_id: string }>(
        ["memberships"],
        `select school_id from memberships where user_id = $1 limit 1`,
        [userId]
      );
      if (existingMember.length > 0) {
        throw Object.assign(
          new Error("Akun Google Anda sudah terdaftar pada satu sekolah/madrasah."),
          { code: "ALREADY_MEMBER" }
        );
      }

      // 2. Cek keunikan lintas platform sebelum insert agar pesan fieldErrors lengkap
      const fieldErrors: Record<string, string> = {};
      const { rows: dupNpsn } = await tx.query<{ id: string }>(
        ["schools"],
        `select id from schools where npsn = $1 limit 1`,
        [input.npsn]
      );
      if (dupNpsn.length > 0) fieldErrors.npsn = SCHOOL_UNIQUE_MAP.schools_npsn_uk.message;

      if (nsmValue) {
        const { rows: dupNsm } = await tx.query<{ id: string }>(
          ["schools"],
          `select id from schools where nsm = $1 limit 1`,
          [nsmValue]
        );
        if (dupNsm.length > 0) fieldErrors.nsm = SCHOOL_UNIQUE_MAP.schools_nsm_uk.message;
      }

      const { rows: dupName } = await tx.query<{ id: string }>(
        ["schools"],
        `select id from schools where lower(name) = lower($1) limit 1`,
        [input.name]
      );
      if (dupName.length > 0) fieldErrors.name = SCHOOL_UNIQUE_MAP.schools_name_uk.message;

      const { rows: dupShort } = await tx.query<{ id: string }>(
        ["schools"],
        `select id from schools where lower(short_name) = lower($1) limit 1`,
        [input.shortName]
      );
      if (dupShort.length > 0) fieldErrors.shortName = SCHOOL_UNIQUE_MAP.schools_short_uk.message;

      if (Object.keys(fieldErrors).length > 0) {
        throw Object.assign(new Error("Data satuan pendidikan sudah terdaftar."), {
          code: "VALIDATION_UNIQUE",
          fieldErrors,
        });
      }

      // 3. Ambil paket trial
      const { rows: trialRows } = await tx.query<{
        id: string;
        duration_unit: "day" | "month";
        duration_value: number;
        trial_print_limit: number | null;
      }>(
        ["plans"],
        `select id, duration_unit, duration_value, trial_print_limit
         from plans
         where is_trial = true
         order by display_order asc
         limit 1`
      );

      const trialPlan = trialRows[0];
      if (!trialPlan) {
        throw new Error(
          "Paket trial bawaan belum tersedia di database. Jalankan db/schema.sql terlebih dahulu."
        );
      }

      const now = new Date();
      const trialEndsAt = addPlanDuration(now, {
        durationUnit: trialPlan.duration_unit,
        durationValue: trialPlan.duration_value,
      });

      // 4. Buat sekolah/madrasah (dengan fallback aman bila migrasi kolom legal belum dijalankan)
      let schoolId: string;
      await tx.query(["schools"], `savepoint sp_school_legal_consent`);
      try {
        const { rows: createdSchools } = await tx.query<{ id: string }>(
          ["schools"],
          `insert into schools (
             institution_type, name, short_name, school_code, npsn, nsm,
             head_name, treasurer_name, address, timezone,
             status, trial_used, trial_started_at, trial_ends_at,
             profile_completed, legal_accepted_at, legal_accepted_version, created_by
           )
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'trial',true,$11,$12,$13,$14,$15,$16)
           returning id`,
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
            now.toISOString(),
            trialEndsAt.toISOString(),
            profileCompleted,
            now.toISOString(),
            CURRENT_LEGAL_VERSION,
            userId,
          ]
        );
        await tx.query(["schools"], `release savepoint sp_school_legal_consent`);
        schoolId = createdSchools[0].id;
      } catch (insertErr: unknown) {
        const pgErr = insertErr as { code?: string };
        if (pgErr?.code !== "42703") {
          throw insertErr;
        }
        await tx.query(["schools"], `rollback to savepoint sp_school_legal_consent`);
        await tx.query(["schools"], `release savepoint sp_school_legal_consent`);
        const { rows: createdSchools } = await tx.query<{ id: string }>(
          ["schools"],
          `insert into schools (
             institution_type, name, short_name, school_code, npsn, nsm,
             head_name, treasurer_name, address, timezone,
             status, trial_used, trial_started_at, trial_ends_at,
             profile_completed, created_by
           )
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'trial',true,$11,$12,$13,$14)
           returning id`,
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
            now.toISOString(),
            trialEndsAt.toISOString(),
            profileCompleted,
            userId,
          ]
        );
        schoolId = createdSchools[0].id;
      }

      // 5. Pendaftar otomatis menjadi school_admin
      await tx.query(
        ["memberships"],
        `insert into memberships (user_id, school_id, role, status)
         values ($1, $2, 'school_admin', 'active')`,
        [userId, schoolId]
      );

      // 6. Buat langganan trial otomatis
      const { rows: createdSubs } = await tx.query<{ id: string }>(
        ["subscriptions"],
        `insert into subscriptions (school_id, plan_id, status, source, period_start, period_end, verified_at)
         values ($1, $2, 'trial', 'trial', $3, $4, $3)
         returning id`,
        [schoolId, trialPlan.id, now.toISOString(), trialEndsAt.toISOString()]
      );
      const subId = createdSubs[0].id;

      await tx.query(
        ["schools"],
        `update schools set active_subscription_id = $1 where id = $2`,
        [subId, schoolId]
      );

      return {
        schoolId,
        schoolCode,
        trialEndsAtIso: trialEndsAt.toISOString(),
        trialDays:
          trialPlan.duration_unit === "day" && trialPlan.duration_value > 0
            ? trialPlan.duration_value
            : 7,
        trialPrintLimit: trialPlan.trial_print_limit ?? 3,
      };
    });

    // 7. Kirim email selamat datang via relai Gmail API (tidak membatalkan pendaftaran jika gagal)
    const welcomeMail = buildWelcomeEmail({
      schoolName: input.name,
      adminName: input.headName || input.name,
      trialDays: result.trialDays,
      trialPrintLimit: result.trialPrintLimit,
    });
    await sendLoggedEmail({
      schoolId: result.schoolId,
      kind: "welcome",
      recipients: [userEmail.toLowerCase()],
      subject: welcomeMail.subject,
      html: welcomeMail.html,
    }).catch(() => undefined);

    return okResult({
      schoolId: result.schoolId,
      schoolCode: result.schoolCode,
      trialEndsAtIso: result.trialEndsAtIso,
    });
  } catch (error) {
    const errObj = error as {
      code?: string;
      constraint?: string;
      fieldErrors?: Record<string, string>;
      message?: string;
    };

    if (errObj.code === "ALREADY_MEMBER") {
      return errResult("CONFLICT", errObj.message || "Akun sudah tergabung di sekolah lain.");
    }
    if (errObj.code === "VALIDATION_UNIQUE" && errObj.fieldErrors) {
      return errResult(
        "VALIDATION",
        "Beberapa data sudah digunakan oleh satuan pendidikan lain.",
        errObj.fieldErrors
      );
    }
    if (errObj.code === "23505") {
      const mapped = mapSchoolUniqueConstraintError(errObj.constraint);
      if (mapped) {
        return errResult("VALIDATION", mapped.message, { [mapped.field]: mapped.message });
      }
      return errResult("CONFLICT", "Data yang dimasukkan sudah terdaftar.");
    }

    return errResult(
      "UNKNOWN",
      errObj.message || "Gagal mendaftarkan sekolah. Silakan coba lagi."
    );
  }
}

import { unstable_cache } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { platformQuery, withPlatformTx } from "../platform";

export type SocialPlatformKey =
  | "facebook"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "x"
  | "linkedin"
  | "telegram"
  | "website"
  | "other";

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatformKey;
  label: string;
  url: string;
}

export interface PlatformSettingsRow {
  id: number;
  platform_name: string;
  logo_path: string | null;
  fee_fixed_idr: string;
  fee_percent: string;
  addon_price_single_idr: string;
  addon_price_package_idr: string;
  qris_image_path: string | null;
  support_email?: string | null;
  support_whatsapp?: string | null;
  support_address?: string | null;
  social_links?: unknown;
  updated_by: string | null;
  updated_at: Date;
}

export interface PlatformSettings {
  id: number;
  platformName: string;
  logoPath: string | null;
  feeFixedIdr: number;
  feePercent: number;
  addonPriceSingleIdr: number;
  addonPricePackageIdr: number;
  qrisImagePath: string | null;
  supportEmail: string | null;
  supportWhatsapp: string | null;
  supportAddress: string | null;
  socialLinks: SocialLinkItem[];
  updatedBy: string | null;
  updatedAt: Date;
}

export interface PlanRecord {
  id: string;
  name: string;
  priceIdr: number;
  durationUnit: "day" | "month";
  durationValue: number;
  accountLimit: number;
  featurePackagePrint: boolean;
  featureEmailSend: boolean;
  emailQuotaSingle: number | null;
  emailQuotaPackage: number | null;
  renewalDiscountPercent: number;
  displayOrder: number;
  visibleOnLanding: boolean;
  isTrial: boolean;
  trialPrintLimit: number | null;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminPlanRecord extends PlanRecord {
  isInUse: boolean;
}

export interface BankAccountRecord {
  id: string;
  bankName: string;
  accountNumber: string;
  holderName: string;
  isActive: boolean;
  displayOrder: number;
}

export interface AdminOverviewStats {
  totalTenants: number;
  activeTenants: number;
  trialTenants: number;
  expiredTenants: number;
  suspendedTenants: number;
  pendingPayments: number;
}

interface PlanRow {
  id: string;
  name: string;
  price_idr: string;
  duration_unit: "day" | "month";
  duration_value: number;
  account_limit: number;
  feature_package_print: boolean;
  feature_email_send: boolean;
  email_quota_single: string | null;
  email_quota_package: string | null;
  renewal_discount_percent: string;
  display_order: number;
  visible_on_landing: boolean;
  is_trial: boolean;
  trial_print_limit: number | null;
  archived_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface AdminPlanRow extends PlanRow {
  is_in_use: boolean;
}

function mapPlanRow(row: PlanRow): PlanRecord {
  return {
    id: row.id,
    name: row.name,
    priceIdr: Number(row.price_idr),
    durationUnit: row.duration_unit,
    durationValue: row.duration_value,
    accountLimit: row.account_limit,
    featurePackagePrint: row.feature_package_print,
    featureEmailSend: row.feature_email_send,
    emailQuotaSingle:
      row.email_quota_single === null ? null : Number(row.email_quota_single),
    emailQuotaPackage:
      row.email_quota_package === null ? null : Number(row.email_quota_package),
    renewalDiscountPercent: Number(row.renewal_discount_percent),
    displayOrder: row.display_order,
    visibleOnLanding: row.visible_on_landing,
    isTrial: row.is_trial,
    trialPrintLimit: row.trial_print_limit,
    archivedAt: row.archived_at ? new Date(row.archived_at) : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

const VALID_SOCIAL_PLATFORMS = new Set<SocialPlatformKey>([
  "facebook",
  "instagram",
  "youtube",
  "tiktok",
  "x",
  "linkedin",
  "telegram",
  "website",
  "other",
]);

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeSocialLinks(raw: unknown): SocialLinkItem[] {
  if (!Array.isArray(raw)) return [];
  const result: SocialLinkItem[] = [];
  for (let i = 0; i < raw.length && result.length < 20; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const url = typeof rec.url === "string" ? rec.url.trim() : "";
    const label = typeof rec.label === "string" ? rec.label.trim().slice(0, 60) : "";
    const rawPlatform = typeof rec.platform === "string" ? rec.platform.trim().toLowerCase() : "other";
    const platform: SocialPlatformKey = VALID_SOCIAL_PLATFORMS.has(rawPlatform as SocialPlatformKey)
      ? (rawPlatform as SocialPlatformKey)
      : "other";
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim().slice(0, 64) : `social-${i + 1}`;
    if (!url || url.length > 500 || !isSafeHttpUrl(url)) continue;
    result.push({
      id,
      platform,
      label: label || platform.charAt(0).toUpperCase() + platform.slice(1),
      url,
    });
  }
  return result;
}

function mapSettingsRow(row: PlatformSettingsRow): PlatformSettings {
  return {
    id: row.id,
    platformName: row.platform_name,
    logoPath: row.logo_path,
    feeFixedIdr: Number(row.fee_fixed_idr),
    feePercent: Number(row.fee_percent),
    addonPriceSingleIdr: Number(row.addon_price_single_idr),
    addonPricePackageIdr: Number(row.addon_price_package_idr),
    qrisImagePath: row.qris_image_path,
    supportEmail: row.support_email ?? null,
    supportWhatsapp: row.support_whatsapp ?? null,
    supportAddress: row.support_address ?? null,
    socialLinks: normalizeSocialLinks(row.social_links),
    updatedBy: row.updated_by,
    updatedAt: new Date(row.updated_at),
  };
}

interface SerializedPlatformSettings extends Omit<PlatformSettings, "updatedAt"> {
  updatedAtIso: string;
}

const getCachedPlatformSettings = unstable_cache(
  async (): Promise<SerializedPlatformSettings | null> => {
    const { rows } = await platformQuery<PlatformSettingsRow>(
      ["platform_settings"],
      `select * from platform_settings where id = 1 limit 1`
    );
    if (!rows[0]) return null;
    const mapped = mapSettingsRow(rows[0]);
    const { updatedAt, ...rest } = mapped;
    return {
      ...rest,
      updatedAtIso: updatedAt.toISOString(),
    };
  },
  ["platform-settings-v1"],
  { revalidate: 180, tags: [CACHE_TAGS.platformSettings] }
);

export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  const cached = await getCachedPlatformSettings();
  if (!cached) return null;
  const { updatedAtIso, ...rest } = cached;
  return {
    ...rest,
    updatedAt: new Date(updatedAtIso),
  };
}

export async function updatePlatformSettings(
  input: Partial<{
    platformName: string;
    logoPath: string | null;
    feeFixedIdr: number;
    feePercent: number;
    addonPriceSingleIdr: number;
    addonPricePackageIdr: number;
    qrisImagePath: string | null;
    supportEmail: string | null;
    supportWhatsapp: string | null;
    supportAddress: string | null;
    socialLinks: SocialLinkItem[];
  }>,
  updatedBy: string
): Promise<PlatformSettings> {
  return withPlatformTx(async (tx) => {
    const hasContactUpdates =
      "supportEmail" in input ||
      "supportWhatsapp" in input ||
      "supportAddress" in input ||
      "socialLinks" in input;

    if (hasContactUpdates) {
      const { rows } = await tx.query<PlatformSettingsRow>(
        ["platform_settings"],
        `update platform_settings
         set
           platform_name = coalesce($1, platform_name),
           logo_path = case when $2::boolean then $3 else logo_path end,
           fee_fixed_idr = coalesce($4, fee_fixed_idr),
           fee_percent = coalesce($5, fee_percent),
           addon_price_single_idr = coalesce($6, addon_price_single_idr),
           addon_price_package_idr = coalesce($7, addon_price_package_idr),
           qris_image_path = case when $8::boolean then $9 else qris_image_path end,
           support_email = case when $10::boolean then $11 else support_email end,
           support_whatsapp = case when $12::boolean then $13 else support_whatsapp end,
           support_address = case when $14::boolean then $15 else support_address end,
           social_links = case when $16::boolean then $17::jsonb else social_links end,
           updated_by = $18,
           updated_at = now()
         where id = 1
         returning *`,
        [
          input.platformName ?? null,
          "logoPath" in input,
          input.logoPath ?? null,
          input.feeFixedIdr ?? null,
          input.feePercent ?? null,
          input.addonPriceSingleIdr ?? null,
          input.addonPricePackageIdr ?? null,
          "qrisImagePath" in input,
          input.qrisImagePath ?? null,
          "supportEmail" in input,
          input.supportEmail ?? null,
          "supportWhatsapp" in input,
          input.supportWhatsapp ?? null,
          "supportAddress" in input,
          input.supportAddress ?? null,
          "socialLinks" in input,
          JSON.stringify(input.socialLinks ?? []),
          updatedBy,
        ]
      );
      if (!rows[0]) {
        throw new Error("Baris platform_settings (id=1) tidak ditemukan.");
      }
      return mapSettingsRow(rows[0]);
    }

    const { rows } = await tx.query<PlatformSettingsRow>(
      ["platform_settings"],
      `update platform_settings
       set
         platform_name = coalesce($1, platform_name),
         logo_path = case when $2::boolean then $3 else logo_path end,
         fee_fixed_idr = coalesce($4, fee_fixed_idr),
         fee_percent = coalesce($5, fee_percent),
         addon_price_single_idr = coalesce($6, addon_price_single_idr),
         addon_price_package_idr = coalesce($7, addon_price_package_idr),
         qris_image_path = case when $8::boolean then $9 else qris_image_path end,
         updated_by = $10,
         updated_at = now()
       where id = 1
       returning *`,
      [
        input.platformName ?? null,
        "logoPath" in input,
        input.logoPath ?? null,
        input.feeFixedIdr ?? null,
        input.feePercent ?? null,
        input.addonPriceSingleIdr ?? null,
        input.addonPricePackageIdr ?? null,
        "qrisImagePath" in input,
        input.qrisImagePath ?? null,
        updatedBy,
      ]
    );
    if (!rows[0]) {
      throw new Error("Baris platform_settings (id=1) tidak ditemukan.");
    }
    safeRevalidateTag(CACHE_TAGS.platformSettings);
    return mapSettingsRow(rows[0]);
  });
}

export async function listPlans(options?: {
  onlyLanding?: boolean;
  includeArchived?: boolean;
}): Promise<PlanRecord[]> {
  const conditions: string[] = [];
  if (!options?.includeArchived) {
    conditions.push("archived_at is null");
  }
  if (options?.onlyLanding) {
    conditions.push("visible_on_landing = true");
  }
  const whereClause =
    conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
  const { rows } = await platformQuery<PlanRow>(
    ["plans"],
    `select * from plans ${whereClause} order by display_order asc, created_at asc`
  );
  return rows.map(mapPlanRow);
}

export async function listPlansForAdmin(): Promise<AdminPlanRecord[]> {
  const { rows } = await platformQuery<AdminPlanRow>(
    ["plans", "subscriptions", "payment_submissions"],
    `select
       p.*,
       (
         exists (select 1 from subscriptions s where s.plan_id = p.id)
         or exists (select 1 from payment_submissions ps where ps.plan_id = p.id)
       ) as is_in_use
     from plans p
     order by p.display_order asc, p.created_at asc`
  );
  return rows.map((row) => ({
    ...mapPlanRow(row),
    isInUse: Boolean(row.is_in_use),
  }));
}

export async function getPlanById(planId: string): Promise<PlanRecord | null> {
  const { rows } = await platformQuery<PlanRow>(
    ["plans"],
    `select * from plans where id = $1 limit 1`,
    [planId]
  );
  return rows[0] ? mapPlanRow(rows[0]) : null;
}

export async function getTrialPlan(): Promise<PlanRecord | null> {
  const { rows } = await platformQuery<PlanRow>(
    ["plans"],
    `select * from plans where is_trial = true order by display_order asc limit 1`
  );
  return rows[0] ? mapPlanRow(rows[0]) : null;
}

export async function listBankAccounts(options?: {
  onlyActive?: boolean;
}): Promise<BankAccountRecord[]> {
  const whereClause = options?.onlyActive ? "where is_active = true" : "";
  const { rows } = await platformQuery<{
    id: string;
    bank_name: string;
    account_number: string;
    holder_name: string;
    is_active: boolean;
    display_order: number;
  }>(
    ["bank_accounts"],
    `select id, bank_name, account_number, holder_name, is_active, display_order
     from bank_accounts
     ${whereClause}
     order by display_order asc, bank_name asc`
  );
  return rows.map((r) => ({
    id: r.id,
    bankName: r.bank_name,
    accountNumber: r.account_number,
    holderName: r.holder_name,
    isActive: r.is_active,
    displayOrder: r.display_order,
  }));
}

export async function createBankAccount(input: {
  bankName: string;
  accountNumber: string;
  holderName: string;
  isActive?: boolean;
  displayOrder?: number;
}): Promise<BankAccountRecord> {
  return withPlatformTx(async (tx) => {
    const { rows } = await tx.query<{
      id: string;
      bank_name: string;
      account_number: string;
      holder_name: string;
      is_active: boolean;
      display_order: number;
    }>(
      ["bank_accounts"],
      `insert into bank_accounts (bank_name, account_number, holder_name, is_active, display_order)
       values ($1, $2, $3, $4, $5)
       returning id, bank_name, account_number, holder_name, is_active, display_order`,
      [
        input.bankName,
        input.accountNumber,
        input.holderName,
        input.isActive ?? true,
        input.displayOrder ?? 0,
      ]
    );
    const r = rows[0];
    return {
      id: r.id,
      bankName: r.bank_name,
      accountNumber: r.account_number,
      holderName: r.holder_name,
      isActive: r.is_active,
      displayOrder: r.display_order,
    };
  });
}

/**
 * Statistik ringkas dashboard Super Admin.
 * Hanya membaca tabel platform (`schools` dan `payment_submissions`),
 * TIDAK pernah membaca tabel `documents` [A2][J47].
 */
const getCachedAdminOverviewStats = unstable_cache(
  async (): Promise<AdminOverviewStats> => {
    const { rows } = await platformQuery<{
      total: string;
      active: string;
      trial: string;
      expired: string;
      suspended: string;
      pending: string;
    }>(
      ["schools", "payment_submissions"],
      `select
         count(*)::text as total,
         count(*) filter (where status = 'active')::text as active,
         count(*) filter (where status = 'trial')::text as trial,
         count(*) filter (where status = 'expired')::text as expired,
         count(*) filter (where status = 'suspended')::text as suspended,
         (select count(*)::text from payment_submissions where status = 'pending_verification') as pending
       from schools`
    );

    const row = rows[0];
    return {
      totalTenants: Number(row?.total ?? 0),
      activeTenants: Number(row?.active ?? 0),
      trialTenants: Number(row?.trial ?? 0),
      expiredTenants: Number(row?.expired ?? 0),
      suspendedTenants: Number(row?.suspended ?? 0),
      pendingPayments: Number(row?.pending ?? 0),
    };
  },
  ["admin-overview-stats-v1"],
  { revalidate: 30, tags: [CACHE_TAGS.adminOverviewStats] }
);

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  return getCachedAdminOverviewStats();
}

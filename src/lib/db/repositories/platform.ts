import { withPlatformTx } from "../platform";

export interface PlatformSettingsRow {
  id: number;
  platform_name: string;
  logo_path: string | null;
  fee_fixed_idr: string;
  fee_percent: string;
  addon_price_single_idr: string;
  addon_price_package_idr: string;
  qris_image_path: string | null;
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
  createdAt: Date;
  updatedAt: Date;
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
  created_at: Date;
  updated_at: Date;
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
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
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
    updatedBy: row.updated_by,
    updatedAt: new Date(row.updated_at),
  };
}

export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  return withPlatformTx(async (tx) => {
    const { rows } = await tx.query<PlatformSettingsRow>(
      ["platform_settings"],
      `select * from platform_settings where id = 1 limit 1`
    );
    return rows[0] ? mapSettingsRow(rows[0]) : null;
  });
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
  }>,
  updatedBy: string
): Promise<PlatformSettings> {
  return withPlatformTx(async (tx) => {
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
    return mapSettingsRow(rows[0]);
  });
}

export async function listPlans(options?: {
  onlyLanding?: boolean;
}): Promise<PlanRecord[]> {
  return withPlatformTx(async (tx) => {
    const whereClause = options?.onlyLanding ? "where visible_on_landing = true" : "";
    const { rows } = await tx.query<PlanRow>(
      ["plans"],
      `select * from plans ${whereClause} order by display_order asc, created_at asc`
    );
    return rows.map(mapPlanRow);
  });
}

export async function getPlanById(planId: string): Promise<PlanRecord | null> {
  return withPlatformTx(async (tx) => {
    const { rows } = await tx.query<PlanRow>(
      ["plans"],
      `select * from plans where id = $1 limit 1`,
      [planId]
    );
    return rows[0] ? mapPlanRow(rows[0]) : null;
  });
}

export async function getTrialPlan(): Promise<PlanRecord | null> {
  return withPlatformTx(async (tx) => {
    const { rows } = await tx.query<PlanRow>(
      ["plans"],
      `select * from plans where is_trial = true order by display_order asc limit 1`
    );
    return rows[0] ? mapPlanRow(rows[0]) : null;
  });
}

export async function listBankAccounts(options?: {
  onlyActive?: boolean;
}): Promise<BankAccountRecord[]> {
  return withPlatformTx(async (tx) => {
    const whereClause = options?.onlyActive ? "where is_active = true" : "";
    const { rows } = await tx.query<{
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
  });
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
export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  return withPlatformTx(async (tx) => {
    const { rows: schoolRows } = await tx.query<{
      total: string;
      active: string;
      trial: string;
      expired: string;
      suspended: string;
    }>(
      ["schools"],
      `select
         count(*)::text as total,
         count(*) filter (where status = 'active')::text as active,
         count(*) filter (where status = 'trial')::text as trial,
         count(*) filter (where status = 'expired')::text as expired,
         count(*) filter (where status = 'suspended')::text as suspended
       from schools`
    );

    const { rows: payRows } = await tx.query<{ pending: string }>(
      ["payment_submissions"],
      `select count(*)::text as pending
       from payment_submissions
       where status = 'pending_verification'`
    );

    const s = schoolRows[0];
    const p = payRows[0];

    return {
      totalTenants: Number(s?.total ?? 0),
      activeTenants: Number(s?.active ?? 0),
      trialTenants: Number(s?.trial ?? 0),
      expiredTenants: Number(s?.expired ?? 0),
      suspendedTenants: Number(s?.suspended ?? 0),
      pendingPayments: Number(p?.pending ?? 0),
    };
  });
}

import { withPlatformTx } from "./db/platform";

export type EffectiveTenantStatus = "suspended" | "active" | "trial" | "expired";

export interface TenantStateRecord {
  schoolId: string;
  schoolStatus: "trial" | "active" | "expired" | "suspended";
  trialEndsAt: Date | null;
  trialPrintCount: number;
  trialPrintLimit: number;
  activeSubscription: {
    id: string;
    status: "trial" | "active" | "expired" | "cancelled";
    source: "trial" | "payment" | "manual_adjustment";
    periodEnd: Date;
    featurePackagePrint: boolean;
    featureEmailSend: boolean;
  } | null;
}

export interface TenantState {
  schoolId: string;
  status: EffectiveTenantStatus;
  endsAt: Date | null;
  isReadOnly: boolean;
  forceLogoutStaff: boolean;
  canWriteDocuments: boolean;
  canPrintSingle: boolean;
  canPrintPackage: boolean;
  canSendEmail: boolean;
  trialPrintCount: number;
  trialPrintLimit: number;
  reasonMessage: string | null;
}

/**
 * Menghitung status efektif tenant sesuai prioritas §10.3:
 * 1. `suspended` (manual Super Admin) menang di atas segalanya
 * 2. langganan aktif berbayar (period_end >= now) -> `active`
 * 3. trial (trial_ends_at >= now) -> `trial`
 * 4. selain itu -> `expired` (termasuk trial habis)
 */
export function computeTenantState(
  record: TenantStateRecord,
  now: Date = new Date()
): TenantState {
  const nowMs = now.getTime();
  const sub = record.activeSubscription;

  // 1. Suspended menang di atas segalanya
  if (record.schoolStatus === "suspended") {
    return {
      schoolId: record.schoolId,
      status: "suspended",
      endsAt: sub?.periodEnd ?? record.trialEndsAt ?? null,
      isReadOnly: true,
      forceLogoutStaff: true,
      canWriteDocuments: false,
      canPrintSingle: false,
      canPrintPackage: false,
      canSendEmail: false,
      trialPrintCount: record.trialPrintCount,
      trialPrintLimit: record.trialPrintLimit,
      reasonMessage:
        "Akun sekolah Anda sedang ditangguhkan oleh Super Admin. Akses dibatasi hanya-baca.",
    };
  }

  // 2. Langganan berbayar aktif (source != 'trial') dan period_end >= now
  if (
    sub &&
    sub.status === "active" &&
    sub.source !== "trial" &&
    sub.periodEnd.getTime() >= nowMs
  ) {
    return {
      schoolId: record.schoolId,
      status: "active",
      endsAt: sub.periodEnd,
      isReadOnly: false,
      forceLogoutStaff: false,
      canWriteDocuments: true,
      canPrintSingle: true,
      canPrintPackage: sub.featurePackagePrint,
      canSendEmail: sub.featureEmailSend,
      trialPrintCount: record.trialPrintCount,
      trialPrintLimit: record.trialPrintLimit,
      reasonMessage: null,
    };
  }

  // 3. Trial masih berjalan (trial_ends_at >= now)
  const effectiveTrialEnd =
    record.trialEndsAt ?? (sub && sub.source === "trial" ? sub.periodEnd : null);

  if (
    (record.schoolStatus === "trial" || sub?.source === "trial") &&
    effectiveTrialEnd &&
    effectiveTrialEnd.getTime() >= nowMs
  ) {
    return {
      schoolId: record.schoolId,
      status: "trial",
      endsAt: effectiveTrialEnd,
      isReadOnly: false,
      forceLogoutStaff: false,
      canWriteDocuments: true,
      canPrintSingle: record.trialPrintCount < record.trialPrintLimit,
      canPrintPackage: false,
      canSendEmail: false,
      trialPrintCount: record.trialPrintCount,
      trialPrintLimit: record.trialPrintLimit,
      reasonMessage: null,
    };
  }

  // 4. Expired (termasuk trial habis)
  return {
    schoolId: record.schoolId,
    status: "expired",
    endsAt: sub?.periodEnd ?? effectiveTrialEnd ?? null,
    isReadOnly: true,
    forceLogoutStaff: true,
    canWriteDocuments: false,
    canPrintSingle: false,
    canPrintPackage: false,
    canSendEmail: false,
    trialPrintCount: record.trialPrintCount,
    trialPrintLimit: record.trialPrintLimit,
    reasonMessage:
      "Masa langganan atau trial sekolah Anda telah berakhir. Buka menu Langgananku untuk mengaktifkan paket berbayar.",
  };
}

export interface TenantStateRepository {
  findBySchoolId(schoolId: string): Promise<TenantStateRecord | null>;
}

const defaultRepository: TenantStateRepository = {
  async findBySchoolId(schoolId: string): Promise<TenantStateRecord | null> {
    return withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{
        school_id: string;
        school_status: "trial" | "active" | "expired" | "suspended";
        trial_ends_at: Date | null;
        trial_print_count: number;
        sub_id: string | null;
        sub_status: "trial" | "active" | "expired" | "cancelled" | null;
        sub_source: "trial" | "payment" | "manual_adjustment" | null;
        sub_period_end: Date | null;
        feature_package_print: boolean | null;
        feature_email_send: boolean | null;
        trial_print_limit: number | null;
      }>(
        ["schools", "subscriptions", "plans"],
        `select
           s.id as school_id,
           s.status as school_status,
           s.trial_ends_at,
           s.trial_print_count,
           sub.id as sub_id,
           sub.status as sub_status,
           sub.source as sub_source,
           sub.period_end as sub_period_end,
           p.feature_package_print,
           p.feature_email_send,
           p.trial_print_limit
         from schools s
         left join subscriptions sub on sub.id = s.active_subscription_id
         left join plans p on p.id = sub.plan_id
         where s.id = $1
         limit 1`,
        [schoolId]
      );

      const row = rows[0];
      if (!row) return null;

      return {
        schoolId: row.school_id,
        schoolStatus: row.school_status,
        trialEndsAt: row.trial_ends_at ? new Date(row.trial_ends_at) : null,
        trialPrintCount: row.trial_print_count ?? 0,
        trialPrintLimit: row.trial_print_limit ?? 3,
        activeSubscription:
          row.sub_id && row.sub_status && row.sub_source && row.sub_period_end
            ? {
                id: row.sub_id,
                status: row.sub_status,
                source: row.sub_source,
                periodEnd: new Date(row.sub_period_end),
                featurePackagePrint: Boolean(row.feature_package_print),
                featureEmailSend: Boolean(row.feature_email_send),
              }
            : null,
      };
    });
  },
};

export async function resolveTenantState(
  schoolId: string,
  options?: {
    repo?: TenantStateRepository;
    now?: Date;
  }
): Promise<TenantState | null> {
  const repo = options?.repo ?? defaultRepository;
  const record = await repo.findBySchoolId(schoolId);
  if (!record) return null;
  return computeTenantState(record, options?.now ?? new Date());
}

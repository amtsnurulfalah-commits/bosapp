import { withPlatformTx } from "@/lib/db/platform";
import { resolveTenantState } from "@/lib/tenant-state";
import type { QuotaSnapshot } from "./rules";

export interface SchoolQuotaState extends QuotaSnapshot {
  subscriptionId: string | null;
  planRemainingSingle: number | null; // null = tanpa batas
  planRemainingPackage: number | null;
}

export async function getSchoolQuotaState(
  schoolId: string
): Promise<SchoolQuotaState | null> {
  const tenantState = await resolveTenantState(schoolId);
  if (!tenantState) return null;

  return withPlatformTx(async (tx) => {
    const { rows } = await tx.query<{
      subscription_id: string | null;
      feature_email_send: boolean | null;
      feature_package_print: boolean | null;
      email_quota_single: string | null;
      email_quota_package: string | null;
      single_used: string | null;
      package_used: string | null;
      addon_single: string | null;
      addon_package: string | null;
    }>(
      ["schools", "subscriptions", "plans"],
      `select
         sub.id as subscription_id,
         p.feature_email_send,
         p.feature_package_print,
         p.email_quota_single,
         p.email_quota_package,
         u.single_used,
         u.package_used,
         aq.single_remaining as addon_single,
         aq.package_remaining as addon_package
       from schools s
       left join subscriptions sub on sub.id = s.active_subscription_id
       left join plans p on p.id = sub.plan_id
       left join subscription_email_usage u on u.subscription_id = sub.id
       left join school_addon_quota aq on aq.school_id = s.id
       where s.id = $1
       limit 1`,
      [schoolId]
    );

    const r = rows[0];
    const planQuotaSingle =
      r?.email_quota_single === null || r?.email_quota_single === undefined
        ? r?.subscription_id
          ? null
          : 0
        : Number(r.email_quota_single);
    const planQuotaPackage =
      r?.email_quota_package === null || r?.email_quota_package === undefined
        ? r?.subscription_id
          ? null
          : 0
        : Number(r.email_quota_package);

    const planUsedSingle = Number(r?.single_used ?? 0);
    const planUsedPackage = Number(r?.package_used ?? 0);
    const addonRemainingSingle = Number(r?.addon_single ?? 0);
    const addonRemainingPackage = Number(r?.addon_package ?? 0);

    return {
      subscriptionId: r?.subscription_id ?? null,
      tenantStatus: tenantState.status,
      featureEmailSend: Boolean(r?.feature_email_send),
      featurePackagePrint: Boolean(r?.feature_package_print),
      planQuotaSingle,
      planQuotaPackage,
      planUsedSingle,
      planUsedPackage,
      planRemainingSingle:
        planQuotaSingle === null ? null : Math.max(0, planQuotaSingle - planUsedSingle),
      planRemainingPackage:
        planQuotaPackage === null ? null : Math.max(0, planQuotaPackage - planUsedPackage),
      addonRemainingSingle,
      addonRemainingPackage,
    };
  });
}

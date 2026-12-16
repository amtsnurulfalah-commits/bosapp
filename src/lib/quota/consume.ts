import { withPlatformTx } from "@/lib/db/platform";
import { decideQuotaConsumption } from "./rules";
import { getSchoolQuotaState } from "./state";

export interface ConsumeQuotaResult {
  ok: boolean;
  source?: "unlimited" | "plan" | "addon";
  reason?: string;
}

/**
 * Mengurangi kuota kirim email tepat 1 secara transaksional:
 * menghabiskan kuota paket periode berjalan lebih dulu, baru kuota add-on [G41].
 */
export async function consumeEmailQuota(
  schoolId: string,
  kind: "single" | "package"
): Promise<ConsumeQuotaResult> {
  const state = await getSchoolQuotaState(schoolId);
  if (!state) {
    return { ok: false, reason: "Data kuota sekolah tidak ditemukan." };
  }

  const decision = decideQuotaConsumption(state, kind);
  if (!decision.allowed) {
    return { ok: false, reason: decision.reason };
  }

  if (decision.source === "unlimited") {
    return { ok: true, source: "unlimited" };
  }

  return withPlatformTx(async (tx) => {
    if (decision.source === "plan" && state.subscriptionId) {
      const col = kind === "single" ? "single_used" : "package_used";
      await tx.query(
        ["subscriptions"],
        `insert into subscription_email_usage (subscription_id, single_used, package_used)
         values ($1, 0, 0) on conflict do nothing`,
        [state.subscriptionId]
      );
      await tx.query(
        ["subscriptions"],
        `update subscription_email_usage set ${col} = ${col} + 1 where subscription_id = $1`,
        [state.subscriptionId]
      );
      return { ok: true, source: "plan" as const };
    }

    const addonCol = kind === "single" ? "single_remaining" : "package_remaining";
    const { rowCount } = await tx.query(
      ["schools"],
      `update school_addon_quota
       set ${addonCol} = ${addonCol} - 1
       where school_id = $1 and ${addonCol} > 0`,
      [schoolId]
    );

    if (!rowCount || rowCount === 0) {
      return { ok: false, reason: "Kuota add-on tidak mencukupi." };
    }

    return { ok: true, source: "addon" as const };
  });
}

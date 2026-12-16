import { withPlatformTx } from "@/lib/db/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";
import { computeNewSubscriptionPeriod } from "./calc";

/**
 * Aktivasi atau perpanjangan manual langganan tenant oleh Super Admin [F39].
 */
export async function manualActivateSubscription(
  adminUserId: string,
  schoolId: string,
  planId: string,
  note: string
): Promise<ActionResult<{ subscriptionId: string; periodEndIso: string }>> {
  if (!note || note.trim().length < 3) {
    return errResult("VALIDATION", "Keterangan penyesuaian wajib diisi.");
  }

  try {
    const out = await withPlatformTx(async (tx) => {
      const { rows: planRows } = await tx.query<{
        id: string;
        duration_unit: "day" | "month";
        duration_value: number;
      }>(
        ["plans"],
        `select id, duration_unit, duration_value from plans where id = $1 limit 1`,
        [planId]
      );
      const plan = planRows[0];
      if (!plan) throw new Error("Paket tidak ditemukan.");

      const { rows: schoolRows } = await tx.query<{ active_subscription_id: string | null }>(
        ["schools"],
        `select active_subscription_id from schools where id = $1 for update`,
        [schoolId]
      );
      if (!schoolRows[0]) throw new Error("Sekolah tidak ditemukan.");

      let currentActiveEnd: Date | null = null;
      if (schoolRows[0].active_subscription_id) {
        const { rows: subRows } = await tx.query<{
          status: string;
          source: string;
          period_end: Date;
        }>(
          ["subscriptions"],
          `select status, source, period_end from subscriptions where id = $1 limit 1`,
          [schoolRows[0].active_subscription_id]
        );
        if (subRows[0] && subRows[0].status === "active" && subRows[0].source !== "trial") {
          currentActiveEnd = new Date(subRows[0].period_end);
        }
      }

      const now = new Date();
      const { periodStart, periodEnd } = computeNewSubscriptionPeriod(
        currentActiveEnd,
        now,
        { durationUnit: plan.duration_unit, durationValue: plan.duration_value }
      );

      const { rows: newSubs } = await tx.query<{ id: string }>(
        ["subscriptions"],
        `insert into subscriptions (school_id, plan_id, status, source, period_start, period_end, verified_at)
         values ($1, $2, 'active', 'manual_adjustment', $3, $4, $3)
         returning id`,
        [schoolId, plan.id, periodStart.toISOString(), periodEnd.toISOString()]
      );
      const subscriptionId = newSubs[0].id;

      await tx.query(
        ["subscriptions"],
        `insert into subscription_email_usage (subscription_id, single_used, package_used)
         values ($1, 0, 0) on conflict do nothing`,
        [subscriptionId]
      );

      await tx.query(
        ["schools"],
        `update schools set active_subscription_id = $1, status = 'active', updated_at = now() where id = $2`,
        [subscriptionId, schoolId]
      );

      await tx.query(
        ["manual_adjustments"],
        `insert into manual_adjustments (school_id, target, new_period_end, note, created_by)
         values ($1, 'subscription', $2, $3, $4)`,
        [schoolId, periodEnd.toISOString(), note.trim(), adminUserId]
      );

      return { subscriptionId, periodEndIso: periodEnd.toISOString() };
    });

    return okResult(out);
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal mengaktifkan langganan secara manual."
    );
  }
}

/**
 * Penyesuaian manual saldo (topup / unique_code, tambah atau kurang) oleh Super Admin [F32].
 */
export async function manualAdjustBalance(
  adminUserId: string,
  schoolId: string,
  balanceType: "topup" | "unique_code",
  deltaIdr: number,
  note: string
): Promise<ActionResult<{ newBalanceIdr: number }>> {
  const delta = Math.trunc(deltaIdr);
  if (delta === 0) {
    return errResult("VALIDATION", "Nominal penyesuaian tidak boleh nol.");
  }
  if (!note || note.trim().length < 3) {
    return errResult("VALIDATION", "Keterangan penyesuaian saldo wajib diisi.");
  }

  const col =
    balanceType === "topup" ? "topup_balance_idr" : "unique_code_balance_idr";
  const target =
    balanceType === "topup" ? "balance_topup" : "balance_unique_code";

  try {
    const newBalanceIdr = await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{ bal: string }>(
        ["school_balances"],
        `select ${col}::text as bal from school_balances where school_id = $1 for update`,
        [schoolId]
      );
      if (!rows[0]) throw new Error("Data saldo sekolah tidak ditemukan.");
      const nextBal = Number(rows[0].bal) + delta;
      if (nextBal < 0) {
        throw new Error("Saldo tidak mencukupi untuk pengurangan sebesar ini.");
      }

      await tx.query(
        ["school_balances"],
        `update school_balances set ${col} = $1 where school_id = $2`,
        [nextBal, schoolId]
      );

      await tx.query(
        ["balance_transactions"],
        `insert into balance_transactions (
           school_id, balance_type, direction, amount_idr, kind, note, adjusted_by
         )
         values ($1, $2, $3, $4, 'manual_adjustment', $5, $6)`,
        [
          schoolId,
          balanceType,
          delta > 0 ? "in" : "out",
          Math.abs(delta),
          note.trim(),
          adminUserId,
        ]
      );

      await tx.query(
        ["manual_adjustments"],
        `insert into manual_adjustments (school_id, target, delta_idr, note, created_by)
         values ($1, $2, $3, $4, $5)`,
        [schoolId, target, delta, note.trim(), adminUserId]
      );

      return nextBal;
    });

    return okResult({ newBalanceIdr });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal menyesuaikan saldo."
    );
  }
}

/**
 * Men-suspend atau memulihkan tenant oleh Super Admin (tanpa hapus permanen) [J48].
 */
export async function toggleSchoolSuspend(
  schoolId: string,
  suspend: boolean
): Promise<ActionResult<{ status: string }>> {
  try {
    const status = await withPlatformTx(async (tx) => {
      if (suspend) {
        await tx.query(
          ["schools"],
          `update schools set status = 'suspended', updated_at = now() where id = $1`,
          [schoolId]
        );
        return "suspended";
      }

      // Pulihkan berdasarkan langganan aktif atau trial
      const { rows } = await tx.query<{
        trial_ends_at: Date | null;
        sub_status: string | null;
        sub_source: string | null;
        sub_period_end: Date | null;
      }>(
        ["schools", "subscriptions"],
        `select s.trial_ends_at, sub.status as sub_status, sub.source as sub_source, sub.period_end as sub_period_end
         from schools s
         left join subscriptions sub on sub.id = s.active_subscription_id
         where s.id = $1 limit 1`,
        [schoolId]
      );
      const r = rows[0];
      if (!r) throw new Error("Tenant tidak ditemukan.");

      const nowMs = Date.now();
      let restored: "active" | "trial" | "expired" = "expired";
      if (
        r.sub_status === "active" &&
        r.sub_source !== "trial" &&
        r.sub_period_end &&
        new Date(r.sub_period_end).getTime() >= nowMs
      ) {
        restored = "active";
      } else if (r.trial_ends_at && new Date(r.trial_ends_at).getTime() >= nowMs) {
        restored = "trial";
      }

      await tx.query(
        ["schools"],
        `update schools set status = $1, updated_at = now() where id = $2`,
        [restored, schoolId]
      );
      return restored;
    });

    return okResult({ status });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal mengubah status tenant."
    );
  }
}

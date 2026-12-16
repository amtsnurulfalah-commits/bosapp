import {
  getPlanById,
  getTrialPlan,
  listPlans,
  type PlanRecord,
} from "./db/repositories/platform";

export type { PlanRecord };

export async function getPublicCatalogPlans(): Promise<PlanRecord[]> {
  return listPlans({ onlyLanding: true });
}

export async function getAllCatalogPlans(): Promise<PlanRecord[]> {
  return listPlans({ onlyLanding: false });
}

export async function findPlanById(planId: string): Promise<PlanRecord | null> {
  return getPlanById(planId);
}

export async function findTrialPlan(): Promise<PlanRecord | null> {
  return getTrialPlan();
}

export function formatPlanDuration(plan: Pick<PlanRecord, "durationUnit" | "durationValue">): string {
  const unitLabel = plan.durationUnit === "day" ? "hari" : "bulan";
  return `${plan.durationValue} ${unitLabel}`;
}

export function formatQuotaLabel(quota: number | null): string {
  if (quota === null) return "Tanpa batas";
  if (quota === 0) return "Tidak tersedia";
  return `${quota} kirim / periode`;
}

/**
 * Menghitung tanggal berakhir periode baru berdasarkan durasi paket [E24][F39].
 */
export function addPlanDuration(
  baseDate: Date,
  plan: Pick<PlanRecord, "durationUnit" | "durationValue">
): Date {
  const result = new Date(baseDate.getTime());
  if (plan.durationUnit === "day") {
    result.setDate(result.getDate() + plan.durationValue);
  } else {
    result.setMonth(result.getMonth() + plan.durationValue);
  }
  return result;
}

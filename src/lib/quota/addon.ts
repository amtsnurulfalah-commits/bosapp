import { getPlatformSettings } from "@/lib/db/repositories/platform";
import { resolveTenantState } from "@/lib/tenant-state";
import {
  createQuotaAddonSubmission,
  type CreatedSubmissionResult,
  type CreateQuotaAddonSubmissionInput,
} from "@/lib/billing/submissions";
import { errResult, type ActionResult } from "@/lib/action-result";
import { validateAddonOrder } from "./rules";

export async function submitQuotaAddonOrder(
  userId: string,
  userEmail: string,
  schoolId: string,
  role: "school_admin" | "school_staff",
  input: CreateQuotaAddonSubmissionInput
): Promise<ActionResult<CreatedSubmissionResult>> {
  const [state, settings] = await Promise.all([
    resolveTenantState(schoolId),
    getPlatformSettings(),
  ]);

  if (!state) {
    return errResult("NOT_FOUND", "Data sekolah tidak ditemukan.");
  }

  const priceSingle = settings?.addonPriceSingleIdr ?? 1000;
  const pricePackage = settings?.addonPricePackageIdr ?? 1500;

  const check = validateAddonOrder({
    singleQty: input.singleQty,
    packageQty: input.packageQty,
    priceSingleIdr: priceSingle,
    pricePackageIdr: pricePackage,
    tenantStatus: state.status,
    role,
  });

  if (!check.valid) {
    return errResult("VALIDATION", check.message || "Pengajuan add-on kuota tidak valid.");
  }

  return createQuotaAddonSubmission(userId, userEmail, schoolId, input);
}

"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

export interface UpsertPlanInput {
  id?: string;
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
  trialPrintLimit?: number | null;
}

export async function upsertPlanAction(
  input: UpsertPlanInput
): Promise<ActionResult<{ id: string }>> {
  await requireSuperAdmin();

  if (!input.name.trim()) {
    return errResult("VALIDATION", "Nama paket wajib diisi.");
  }
  if (input.durationValue < 1 || input.accountLimit < 1) {
    return errResult("VALIDATION", "Durasi dan batas akun minimal 1.");
  }

  try {
    const id = await withPlatformTx(async (tx) => {
      if (input.id) {
        const { rows } = await tx.query<{ id: string }>(
          ["plans"],
          `update plans
           set
             name = $1,
             price_idr = $2,
             duration_unit = $3,
             duration_value = $4,
             account_limit = $5,
             feature_package_print = $6,
             feature_email_send = $7,
             email_quota_single = $8,
             email_quota_package = $9,
             renewal_discount_percent = $10,
             display_order = $11,
             visible_on_landing = $12,
             trial_print_limit = coalesce($13, trial_print_limit),
             updated_at = now()
           where id = $14
           returning id`,
          [
            input.name.trim(),
            Math.max(0, Math.floor(input.priceIdr)),
            input.durationUnit,
            Math.floor(input.durationValue),
            Math.floor(input.accountLimit),
            input.featurePackagePrint,
            input.featureEmailSend,
            input.emailQuotaSingle,
            input.emailQuotaPackage,
            input.renewalDiscountPercent,
            Math.floor(input.displayOrder),
            input.visibleOnLanding,
            input.trialPrintLimit ?? null,
            input.id,
          ]
        );
        return rows[0].id;
      }

      const { rows } = await tx.query<{ id: string }>(
        ["plans"],
        `insert into plans (
           name, price_idr, duration_unit, duration_value, account_limit,
           feature_package_print, feature_email_send, email_quota_single, email_quota_package,
           renewal_discount_percent, display_order, visible_on_landing
         )
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         returning id`,
        [
          input.name.trim(),
          Math.max(0, Math.floor(input.priceIdr)),
          input.durationUnit,
          Math.floor(input.durationValue),
          Math.floor(input.accountLimit),
          input.featurePackagePrint,
          input.featureEmailSend,
          input.emailQuotaSingle,
          input.emailQuotaPackage,
          input.renewalDiscountPercent,
          Math.floor(input.displayOrder),
          input.visibleOnLanding,
        ]
      );
      return rows[0].id;
    });

    revalidatePath("/admin/paket");
    revalidatePath("/app/langgananku");
    revalidatePath("/");
    return okResult({ id });
  } catch (err) {
    return errResult(
      "UNKNOWN",
      err instanceof Error ? err.message : "Gagal menyimpan paket."
    );
  }
}

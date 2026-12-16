"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import { updatePlatformSettings } from "@/lib/db/repositories/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

export async function saveAddonPricesAction(
  singlePriceIdr: number,
  packagePriceIdr: number
): Promise<ActionResult<{ saved: true }>> {
  const ctx = await requireSuperAdmin();
  const s = Math.floor(singlePriceIdr);
  const p = Math.floor(packagePriceIdr);
  if (s < 100 || p < 100) {
    return errResult("VALIDATION", "Harga per kirim minimal Rp100.");
  }

  await updatePlatformSettings(
    { addonPriceSingleIdr: s, addonPricePackageIdr: p },
    ctx.user.id
  );
  revalidatePath("/admin/kuota");
  revalidatePath("/app/langgananku");
  return okResult({ saved: true });
}

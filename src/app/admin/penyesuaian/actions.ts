"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import {
  manualActivateSubscription,
  manualAdjustBalance,
} from "@/lib/billing/manual";

export async function manualActivateAction(
  schoolId: string,
  planId: string,
  note: string
) {
  const ctx = await requireSuperAdmin();
  const res = await manualActivateSubscription(ctx.user.id, schoolId, planId, note);
  if (res.ok) {
    revalidatePath("/admin/penyesuaian");
    revalidatePath("/admin/tenant");
  }
  return res;
}

export async function manualAdjustBalanceAction(
  schoolId: string,
  balanceType: "topup" | "unique_code",
  deltaIdr: number,
  note: string
) {
  const ctx = await requireSuperAdmin();
  const res = await manualAdjustBalance(
    ctx.user.id,
    schoolId,
    balanceType,
    deltaIdr,
    note
  );
  if (res.ok) {
    revalidatePath("/admin/penyesuaian");
    revalidatePath("/admin/tenant");
  }
  return res;
}

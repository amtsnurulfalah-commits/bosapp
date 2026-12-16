"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import { toggleSchoolSuspend } from "@/lib/billing/manual";

export async function toggleSuspendAction(schoolId: string, suspend: boolean) {
  await requireSuperAdmin();
  const res = await toggleSchoolSuspend(schoolId, suspend);
  if (res.ok) {
    revalidatePath("/admin/tenant");
    revalidatePath("/admin");
  }
  return res;
}

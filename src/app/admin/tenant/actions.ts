"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { requireSuperAdmin } from "@/lib/session";
import { toggleSchoolSuspend } from "@/lib/billing/manual";

export async function toggleSuspendAction(schoolId: string, suspend: boolean) {
  await requireSuperAdmin();
  const res = await toggleSchoolSuspend(schoolId, suspend);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/admin/tenant");
    revalidatePath("/admin");
  }
  return res;
}

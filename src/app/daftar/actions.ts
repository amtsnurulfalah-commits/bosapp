"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { getServerSession } from "@/lib/session";
import { registerTenant, type RegisterTenantResult } from "@/lib/tenant/register";
import { errResult, type ActionResult } from "@/lib/action-result";
import type { RegisterTenantInput } from "@/lib/zod/tenant";

export async function registerTenantAction(
  input: RegisterTenantInput
): Promise<ActionResult<RegisterTenantResult>> {
  const session = await getServerSession();
  if (!session) {
    return errResult(
      "AUTH",
      "Silakan masuk dengan Google terlebih dahulu sebelum mendaftarkan sekolah."
    );
  }

  const result = await registerTenant(session.user.id, session.user.email, input);
  if (result.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/app/dashboard");
    revalidatePath("/bergabung");
  }
  return result;
}

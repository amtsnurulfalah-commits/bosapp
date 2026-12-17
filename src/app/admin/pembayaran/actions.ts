"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { requireSuperAdmin } from "@/lib/session";
import { verifyPaymentSubmission } from "@/lib/billing/verify";
import { classifyMediaPath } from "@/lib/media-access";
import { getProtectedProofUrl } from "@/lib/storage";
import { okResult, type ActionResult } from "@/lib/action-result";

export async function approvePaymentAction(
  submissionId: string,
  receivedAmountIdr: number
) {
  const ctx = await requireSuperAdmin();
  const res = await verifyPaymentSubmission(ctx.user.id, submissionId, {
    action: "approve",
    receivedAmountIdr,
  });
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.adminOverviewStats, CACHE_TAGS.tenantSession);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/admin");
    revalidatePath("/app/langgananku");
  }
  return res;
}

export async function rejectPaymentAction(submissionId: string, reason: string) {
  const ctx = await requireSuperAdmin();
  const res = await verifyPaymentSubmission(ctx.user.id, submissionId, {
    action: "reject",
    reason,
  });
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.adminOverviewStats, CACHE_TAGS.tenantSession);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/admin");
    revalidatePath("/app/langgananku");
  }
  return res;
}

export async function getProofSignedUrlAction(
  proofPath: string
): Promise<ActionResult<{ url: string | null }>> {
  await requireSuperAdmin();
  const decision = classifyMediaPath(proofPath);
  if (!decision.allowed || decision.access !== "payment_proof") {
    return okResult({ url: null });
  }
  const url = getProtectedProofUrl(decision.normalizedPath);
  return okResult({ url });
}

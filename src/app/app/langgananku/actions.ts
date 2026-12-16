"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { requireTenantSession } from "@/lib/session";
import {
  createPackageSubmission,
  createTopupSubmission,
  type CreatePackageSubmissionInput,
  type CreateQuotaAddonSubmissionInput,
  type CreateTopupSubmissionInput,
} from "@/lib/billing/submissions";
import { submitQuotaAddonOrder } from "@/lib/quota/addon";
import { cancelPaymentSubmission } from "@/lib/billing/cancel";
import { uploadPaymentProof } from "@/lib/billing/proof";
import { errResult } from "@/lib/action-result";

async function requireAdminTenant() {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") return null;
  return ctx;
}

export async function submitPackageAction(input: CreatePackageSubmissionInput) {
  const ctx = await requireAdminTenant();
  if (!ctx) return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengajukan paket.");
  const res = await createPackageSubmission(ctx.user.id, ctx.user.email, ctx.schoolId, input);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/app/langgananku");
  }
  return res;
}

export async function submitTopupAction(input: CreateTopupSubmissionInput) {
  const ctx = await requireAdminTenant();
  if (!ctx) return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengajukan topup.");
  const res = await createTopupSubmission(ctx.user.id, ctx.user.email, ctx.schoolId, input);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/app/langgananku");
  }
  return res;
}

export async function cancelSubmissionAction(submissionId: string) {
  const ctx = await requireAdminTenant();
  if (!ctx) return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat membatalkan pengajuan.");
  const res = await cancelPaymentSubmission(ctx.schoolId, submissionId);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/app/langgananku");
  }
  return res;
}

export async function uploadProofAction(formData: FormData) {
  const ctx = await requireAdminTenant();
  if (!ctx) return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengunggah bukti.");
  const submissionId = String(formData.get("submissionId") || "");
  const file = formData.get("file");
  if (!submissionId || !(file instanceof File)) {
    return errResult("VALIDATION", "Pilih berkas bukti pembayaran (PNG/JPEG/WebP maks 5 MB).");
  }
  const res = await uploadPaymentProof(ctx.schoolId, submissionId, file);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/app/langgananku");
  }
  return res;
}

export async function submitQuotaAddonAction(
  input: CreateQuotaAddonSubmissionInput
) {
  const ctx = await requireAdminTenant();
  if (!ctx) {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat membeli add-on kuota.");
  }
  const res = await submitQuotaAddonOrder(
    ctx.user.id,
    ctx.user.email,
    ctx.schoolId,
    ctx.role,
    input
  );
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession, CACHE_TAGS.adminOverviewStats);
    revalidatePath("/app/langgananku");
  }
  return res;
}

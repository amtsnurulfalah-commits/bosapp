"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { requireTenantSession } from "@/lib/session";
import {
  cancelInvitation,
  createInvitation,
  resendInvitationEmail,
  type CreateInvitationResult,
} from "@/lib/users/invitations";
import { setMemberStatus } from "@/lib/users/membership";
import { errResult, type ActionResult } from "@/lib/action-result";
import type { InviteUserInput } from "@/lib/zod/users";

export async function inviteUserAction(
  input: InviteUserInput
): Promise<ActionResult<CreateInvitationResult>> {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengundang pengguna.");
  }
  if (ctx.tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      ctx.tenantState.reasonMessage ||
        "Langganan sekolah sedang tidak aktif. Aksi manajemen pengguna dikunci sementara."
    );
  }

  const res = await createInvitation(ctx.user.id, ctx.schoolId, input);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession);
    revalidatePath("/app/pengguna");
  }
  return res;
}

export async function cancelInvitationAction(
  invitationId: string
): Promise<ActionResult<{ cancelled: true }>> {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat membatalkan undangan.");
  }
  if (ctx.tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      ctx.tenantState.reasonMessage ||
        "Langganan sekolah sedang tidak aktif. Aksi manajemen pengguna dikunci sementara."
    );
  }

  const res = await cancelInvitation(ctx.user.id, ctx.schoolId, invitationId);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession);
    revalidatePath("/app/pengguna");
  }
  return res;
}

export async function resendInvitationAction(
  invitationId: string
): Promise<ActionResult<{ email: string; emailSent: boolean; emailError?: string }>> {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    return errResult(
      "FORBIDDEN",
      "Hanya Admin Sekolah yang dapat mengirim ulang email undangan."
    );
  }
  if (ctx.tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      ctx.tenantState.reasonMessage ||
        "Langganan sekolah sedang tidak aktif. Aksi manajemen pengguna dikunci sementara."
    );
  }

  return resendInvitationEmail(ctx.user.id, ctx.schoolId, invitationId);
}

export async function toggleMemberStatusAction(
  memberId: string,
  nextStatus: "active" | "disabled"
): Promise<ActionResult<{ memberId: string; status: "active" | "disabled" }>> {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengubah status anggota.");
  }
  if (ctx.tenantState?.isReadOnly) {
    return errResult(
      "FORBIDDEN",
      ctx.tenantState.reasonMessage ||
        "Langganan sekolah sedang tidak aktif. Aksi manajemen pengguna dikunci sementara."
    );
  }

  const res = await setMemberStatus(ctx.user.id, ctx.schoolId, memberId, nextStatus);
  if (res.ok) {
    safeRevalidateTag(CACHE_TAGS.tenantSession);
    revalidatePath("/app/pengguna");
  }
  return res;
}

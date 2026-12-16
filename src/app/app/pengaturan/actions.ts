"use server";

import { revalidatePath } from "next/cache";
import { requireTenantSession } from "@/lib/session";
import {
  updateTenantKop,
  updateTenantLogoPath,
  updateTenantNumberTemplates,
  updateTenantProfile,
} from "@/lib/tenant/queries";
import {
  buildSchoolLogoPath,
  deleteFromStorage,
  getPublicStorageUrl,
  uploadToStorage,
  validateImageFile,
} from "@/lib/storage";
import { getTenantSchool } from "@/lib/db/repositories/tenant";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";
import type {
  UpdateKopInput,
  UpdateNumberingTemplatesInput,
  UpdateTenantProfileInput,
} from "@/lib/zod/tenant";

async function requireSchoolAdmin() {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    return null;
  }
  return ctx;
}

export async function saveProfileAction(
  input: UpdateTenantProfileInput
): Promise<ActionResult<{ schoolCode: string; profileCompleted: boolean }>> {
  const ctx = await requireSchoolAdmin();
  if (!ctx) {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengubah profil.");
  }

  const res = await updateTenantProfile(ctx.user.id, ctx.schoolId, input);
  if (res.ok) {
    revalidatePath("/app/pengaturan");
    revalidatePath("/app/dashboard");
  }
  return res;
}

export async function saveKopAction(
  input: UpdateKopInput
): Promise<ActionResult<{ saved: true }>> {
  const ctx = await requireSchoolAdmin();
  if (!ctx) {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengubah KOP surat.");
  }

  const res = await updateTenantKop(ctx.user.id, ctx.schoolId, input);
  if (res.ok) {
    revalidatePath("/app/pengaturan");
  }
  return res;
}

export async function uploadLogoAction(
  formData: FormData
): Promise<ActionResult<{ path: string; url: string | null }>> {
  const ctx = await requireSchoolAdmin();
  if (!ctx) {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat mengunggah logo.");
  }

  const side = formData.get("side");
  if (side !== "left" && side !== "right") {
    return errResult("VALIDATION", "Posisi logo harus kiri atau kanan.");
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return errResult("VALIDATION", "Pilih berkas gambar terlebih dahulu.");
  }

  try {
    const validated = await validateImageFile(file);
    const school = await getTenantSchool(ctx.user.id, ctx.schoolId);
    const oldPath = side === "left" ? school?.logoLeftPath : school?.logoRightPath;

    const newPath = buildSchoolLogoPath(ctx.schoolId, side, validated.extension);
    await uploadToStorage(newPath, validated.buffer, validated.contentType);
    await updateTenantLogoPath(ctx.user.id, ctx.schoolId, side, newPath);

    if (oldPath && oldPath !== newPath) {
      await deleteFromStorage(oldPath);
    }

    revalidatePath("/app/pengaturan");
    return okResult({ path: newPath, url: getPublicStorageUrl(newPath) });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal mengunggah logo."
    );
  }
}

export async function deleteLogoAction(
  side: "left" | "right"
): Promise<ActionResult<{ deleted: true }>> {
  const ctx = await requireSchoolAdmin();
  if (!ctx) {
    return errResult("FORBIDDEN", "Hanya Admin Sekolah yang dapat menghapus logo.");
  }

  const school = await getTenantSchool(ctx.user.id, ctx.schoolId);
  const oldPath = side === "left" ? school?.logoLeftPath : school?.logoRightPath;

  await updateTenantLogoPath(ctx.user.id, ctx.schoolId, side, null);
  if (oldPath) {
    await deleteFromStorage(oldPath);
  }

  revalidatePath("/app/pengaturan");
  return okResult({ deleted: true });
}

export async function saveNumberingAction(
  input: UpdateNumberingTemplatesInput
): Promise<ActionResult<{ saved: true }>> {
  const ctx = await requireSchoolAdmin();
  if (!ctx) {
    return errResult(
      "FORBIDDEN",
      "Hanya Admin Sekolah yang dapat mengubah template penomoran."
    );
  }

  const res = await updateTenantNumberTemplates(ctx.user.id, ctx.schoolId, input);
  if (res.ok) {
    revalidatePath("/app/pengaturan");
  }
  return res;
}

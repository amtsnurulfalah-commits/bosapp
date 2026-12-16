"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import {
  createBankAccount,
  updatePlatformSettings,
} from "@/lib/db/repositories/platform";
import {
  getPublicStorageUrl,
  uploadToStorage,
  validateImageFile,
} from "@/lib/storage";
import { errResult, okResult } from "@/lib/action-result";

export async function savePlatformConfigAction(input: {
  platformName: string;
  feeFixedIdr: number;
  feePercent: number;
  addonPriceSingleIdr: number;
  addonPricePackageIdr: number;
}) {
  const ctx = await requireSuperAdmin();
  if (!input.platformName.trim()) {
    return errResult("VALIDATION", "Nama platform wajib diisi.");
  }

  await updatePlatformSettings(
    {
      platformName: input.platformName.trim(),
      feeFixedIdr: Math.max(0, Math.floor(input.feeFixedIdr)),
      feePercent: Math.max(0, input.feePercent),
      addonPriceSingleIdr: Math.max(100, Math.floor(input.addonPriceSingleIdr)),
      addonPricePackageIdr: Math.max(100, Math.floor(input.addonPricePackageIdr)),
    },
    ctx.user.id
  );

  revalidatePath("/admin/pengaturan");
  revalidatePath("/app/langgananku");
  revalidatePath("/");
  return okResult({ saved: true });
}

export async function uploadPlatformAssetAction(formData: FormData) {
  const ctx = await requireSuperAdmin();
  const kind = formData.get("kind");
  const file = formData.get("file");

  if ((kind !== "logo" && kind !== "qris") || !(file instanceof File)) {
    return errResult("VALIDATION", "Pilih berkas gambar yang valid.");
  }

  try {
    const validated = await validateImageFile(file);
    const objectPath = kind === "logo" ? "platform/logo.png" : "platform/qris.png";
    await uploadToStorage(objectPath, validated.buffer, validated.contentType);
    await updatePlatformSettings(
      kind === "logo" ? { logoPath: objectPath } : { qrisImagePath: objectPath },
      ctx.user.id
    );

    revalidatePath("/admin/pengaturan");
    revalidatePath("/app/langgananku");
    revalidatePath("/");
    return okResult({ path: objectPath, url: getPublicStorageUrl(objectPath) });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal mengunggah aset platform."
    );
  }
}

export async function addBankAccountAction(input: {
  bankName: string;
  accountNumber: string;
  holderName: string;
  displayOrder: number;
}) {
  await requireSuperAdmin();
  if (!input.bankName.trim() || !input.accountNumber.trim() || !input.holderName.trim()) {
    return errResult("VALIDATION", "Nama bank, nomor rekening, dan pemilik wajib diisi.");
  }

  const created = await createBankAccount({
    bankName: input.bankName.trim(),
    accountNumber: input.accountNumber.trim(),
    holderName: input.holderName.trim(),
    displayOrder: Math.floor(input.displayOrder),
    isActive: true,
  });

  revalidatePath("/admin/pengaturan");
  revalidatePath("/app/langgananku");
  return okResult(created);
}

export async function toggleBankAccountAction(bankId: string, isActive: boolean) {
  await requireSuperAdmin();
  await withPlatformTx(async (tx) => {
    await tx.query(
      ["bank_accounts"],
      `update bank_accounts set is_active = $1 where id = $2`,
      [isActive, bankId]
    );
  });
  revalidatePath("/admin/pengaturan");
  revalidatePath("/app/langgananku");
  return okResult({ updated: true });
}

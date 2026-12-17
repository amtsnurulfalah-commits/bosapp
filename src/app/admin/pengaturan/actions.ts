"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import {
  createBankAccount,
  getPlatformSettings,
  normalizeSocialLinks,
  updatePlatformSettings,
  type SocialLinkItem,
} from "@/lib/db/repositories/platform";
import {
  buildPlatformAssetPath,
  deleteFromStorage,
  getPublicStorageUrl,
  uploadToStorage,
  validateImageFile,
} from "@/lib/storage";
import { errResult, okResult } from "@/lib/action-result";

function revalidateBrandingPaths() {
  revalidatePath("/admin/pengaturan");
  revalidatePath("/admin", "layout");
  revalidatePath("/app", "layout");
  revalidatePath("/app/langgananku");
  revalidatePath("/");
  revalidatePath("/masuk");
  revalidatePath("/syarat-ketentuan");
  revalidatePath("/kebijakan-privasi");
  revalidatePath("/keamanan-data");
}

export async function savePlatformConfigAction(input: {
  platformName: string;
  feeFixedIdr: number;
  feePercent: number;
  addonPriceSingleIdr: number;
  addonPricePackageIdr: number;
}) {
  const ctx = await requireSuperAdmin();
  const trimmedName = input.platformName.trim();
  if (!trimmedName || trimmedName.length > 80) {
    return errResult("VALIDATION", "Nama platform wajib diisi (maksimal 80 karakter).");
  }
  if (
    !Number.isFinite(input.feeFixedIdr) ||
    !Number.isFinite(input.feePercent) ||
    !Number.isFinite(input.addonPriceSingleIdr) ||
    !Number.isFinite(input.addonPricePackageIdr)
  ) {
    return errResult("VALIDATION", "Nilai tarif dan biaya layanan harus berupa angka valid.");
  }

  await updatePlatformSettings(
    {
      platformName: trimmedName,
      feeFixedIdr: Math.max(0, Math.floor(input.feeFixedIdr)),
      feePercent: Math.min(100, Math.max(0, Number(input.feePercent.toFixed(2)))),
      addonPriceSingleIdr: Math.max(100, Math.floor(input.addonPriceSingleIdr)),
      addonPricePackageIdr: Math.max(100, Math.floor(input.addonPricePackageIdr)),
    },
    ctx.user.id
  );

  revalidateBrandingPaths();
  return okResult({ saved: true });
}

export async function savePlatformContactAction(input: {
  supportEmail: string;
  supportWhatsapp: string;
  supportAddress: string;
  socialLinks: SocialLinkItem[];
}) {
  const ctx = await requireSuperAdmin();
  const email = input.supportEmail.trim();
  const whatsapp = input.supportWhatsapp.trim();
  const address = input.supportAddress.trim();

  if (email.length > 160 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return errResult("VALIDATION", "Format email dukungan tidak valid (maksimal 160 karakter).");
  }
  if (whatsapp.length > 40) {
    return errResult("VALIDATION", "Nomor WhatsApp / telepon maksimal 40 karakter.");
  }
  if (address.length > 300) {
    return errResult("VALIDATION", "Alamat / domisili maksimal 300 karakter.");
  }
  if (input.socialLinks.length > 20) {
    return errResult("VALIDATION", "Maksimal 20 tautan media sosial yang dapat disimpan.");
  }

  const normalizedLinks: SocialLinkItem[] = [];
  for (let i = 0; i < input.socialLinks.length; i++) {
    const raw = input.socialLinks[i];
    const url = raw.url.trim();
    const label = raw.label.trim().slice(0, 60);
    if (!url && !label) continue;
    let isValidHttp = false;
    try {
      const parsed = new URL(url);
      isValidHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      isValidHttp = false;
    }
    if (!url || url.length > 500 || !isValidHttp) {
      return errResult(
        "VALIDATION",
        `URL media sosial baris ke-${i + 1} tidak valid (wajib http:// atau https://).`
      );
    }
    normalizedLinks.push({
      id: raw.id || `social-${Date.now()}-${i + 1}`,
      platform: raw.platform,
      label: label || raw.platform,
      url,
    });
  }

  try {
    await updatePlatformSettings(
      {
        supportEmail: email || null,
        supportWhatsapp: whatsapp || null,
        supportAddress: address || null,
        socialLinks: normalizeSocialLinks(normalizedLinks),
      },
      ctx.user.id
    );
  } catch (err) {
    return errResult(
      "UNKNOWN",
      err instanceof Error
        ? `Gagal menyimpan kontak platform. Pastikan migrasi db/migrations/2026-12-platform-contact-social.sql sudah dijalankan. (${err.message})`
        : "Gagal menyimpan kontak platform."
    );
  }

  revalidateBrandingPaths();
  return okResult({ saved: true, socialLinks: normalizedLinks });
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
    const current = await getPlatformSettings();
    const oldPath = kind === "logo" ? current?.logoPath : current?.qrisImagePath;
    const objectPath = buildPlatformAssetPath(kind, validated.extension);

    await uploadToStorage(objectPath, validated.buffer, validated.contentType);
    await updatePlatformSettings(
      kind === "logo" ? { logoPath: objectPath } : { qrisImagePath: objectPath },
      ctx.user.id
    );

    if (oldPath && oldPath !== objectPath) {
      await deleteFromStorage(oldPath);
    }

    revalidateBrandingPaths();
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

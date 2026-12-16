import type { EffectiveTenantStatus } from "@/lib/tenant-state";

export const ADDON_MIN_TOTAL_QTY = 5;
export const ADDON_MAX_SUBTOTAL_IDR = 2_000_000;

export interface AddonOrderValidation {
  valid: boolean;
  totalQty: number;
  subtotalIdr: number;
  message?: string;
}

/**
 * Validasi pembelian add-on kuota §12.3 [G40]:
 * - Hanya `school_admin`
 * - Hanya saat langganan berbayar aktif (`status === 'active'`, bukan trial/expired/suspended)
 * - Minimal total gabungan 5 kirim (tunggal + paket >= 5)
 * - Subtotal maksimal Rp2.000.000 (sebelum fee & kode unik)
 */
export function validateAddonOrder(params: {
  singleQty: number;
  packageQty: number;
  priceSingleIdr: number;
  pricePackageIdr: number;
  tenantStatus: EffectiveTenantStatus;
  role: "school_admin" | "school_staff";
}): AddonOrderValidation {
  const singleQty = Math.max(0, Math.floor(params.singleQty));
  const packageQty = Math.max(0, Math.floor(params.packageQty));
  const totalQty = singleQty + packageQty;
  const subtotalIdr =
    singleQty * Math.floor(params.priceSingleIdr) +
    packageQty * Math.floor(params.pricePackageIdr);

  if (params.role !== "school_admin") {
    return {
      valid: false,
      totalQty,
      subtotalIdr,
      message: "Hanya Admin Sekolah yang dapat membeli add-on kuota kirim email.",
    };
  }

  if (params.tenantStatus !== "active") {
    return {
      valid: false,
      totalQty,
      subtotalIdr,
      message:
        "Pembelian add-on kuota hanya tersedia saat langganan berbayar aktif (bukan trial atau hanya-baca).",
    };
  }

  if (totalQty < ADDON_MIN_TOTAL_QTY) {
    return {
      valid: false,
      totalQty,
      subtotalIdr,
      message: `Minimal pembelian add-on adalah total gabungan ${ADDON_MIN_TOTAL_QTY} kirim.`,
    };
  }

  if (subtotalIdr > ADDON_MAX_SUBTOTAL_IDR) {
    return {
      valid: false,
      totalQty,
      subtotalIdr,
      message: `Subtotal pembelian add-on maksimal Rp${ADDON_MAX_SUBTOTAL_IDR.toLocaleString("id-ID")} per pengajuan.`,
    };
  }

  return { valid: true, totalQty, subtotalIdr };
}

export interface QuotaSnapshot {
  tenantStatus: EffectiveTenantStatus;
  featureEmailSend: boolean;
  featurePackagePrint: boolean;
  planQuotaSingle: number | null; // null = tanpa batas
  planQuotaPackage: number | null;
  planUsedSingle: number;
  planUsedPackage: number;
  addonRemainingSingle: number;
  addonRemainingPackage: number;
}

export type QuotaConsumptionDecision =
  | { allowed: true; source: "unlimited" | "plan" | "addon" }
  | { allowed: false; reason: string };

/**
 * Prioritas pemakaian kuota kirim email §12.2 [G41][I43]:
 * 1. Ditolak saat trial atau read-only (expired/suspended).
 * 2. Tunduk pada flag `feature_email_send` (dan `feature_package_print` untuk kirim paket).
 * 3. Menghabiskan kuota paket periode berjalan lebih dulu, baru memakai add-on terpisah per jenis.
 */
export function decideQuotaConsumption(
  snapshot: QuotaSnapshot,
  kind: "single" | "package"
): QuotaConsumptionDecision {
  if (snapshot.tenantStatus === "trial") {
    return {
      allowed: false,
      reason:
        "Fitur kirim dokumen via email tidak tersedia selama masa coba gratis. Aktifkan paket berbayar di Langgananku.",
    };
  }

  if (snapshot.tenantStatus !== "active") {
    return {
      allowed: false,
      reason:
        "Langganan sekolah tidak aktif. Kuota add-on Anda tetap tersimpan dan dapat dipakai kembali setelah langganan berbayar aktif.",
    };
  }

  if (!snapshot.featureEmailSend) {
    return {
      allowed: false,
      reason: "Paket langganan Anda saat ini tidak menyertakan fitur kirim dokumen via email.",
    };
  }

  if (kind === "package" && !snapshot.featurePackagePrint) {
    return {
      allowed: false,
      reason: "Paket langganan Anda saat ini tidak menyertakan fitur Kirim / Cetak Paket.",
    };
  }

  const planQuota =
    kind === "single" ? snapshot.planQuotaSingle : snapshot.planQuotaPackage;
  const planUsed =
    kind === "single" ? snapshot.planUsedSingle : snapshot.planUsedPackage;
  const addonRemaining =
    kind === "single"
      ? snapshot.addonRemainingSingle
      : snapshot.addonRemainingPackage;

  if (planQuota === null) {
    return { allowed: true, source: "unlimited" };
  }

  if (planUsed < planQuota) {
    return { allowed: true, source: "plan" };
  }

  if (addonRemaining > 0) {
    return { allowed: true, source: "addon" };
  }

  const label = kind === "single" ? "dokumen tunggal" : "paket dokumen";
  return {
    allowed: false,
    reason: `Kuota kirim email ${label} Anda habis. Beli add-on kuota di menu Langgananku.`,
  };
}

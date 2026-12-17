"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

export interface UpsertPlanInput {
  id?: string;
  name: string;
  priceIdr: number;
  durationUnit: "day" | "month";
  durationValue: number;
  accountLimit: number;
  featurePackagePrint: boolean;
  featureEmailSend: boolean;
  emailQuotaSingle: number | null;
  emailQuotaPackage: number | null;
  renewalDiscountPercent: number;
  displayOrder: number;
  visibleOnLanding: boolean;
}

function revalidatePlanPaths() {
  revalidatePath("/admin/paket");
  revalidatePath("/admin/penyesuaian");
  revalidatePath("/app/langgananku");
  revalidatePath("/");
}

function normalizeQuota(val: number | null): number | null {
  if (val === null) return null;
  if (!Number.isFinite(val) || val < 0) return NaN;
  return Math.floor(val);
}

export async function upsertPlanAction(
  input: UpsertPlanInput
): Promise<ActionResult<{ id: string }>> {
  await requireSuperAdmin();

  if (!input.name.trim()) {
    return errResult("VALIDATION", "Nama paket wajib diisi.");
  }
  if (!Number.isFinite(input.priceIdr) || input.priceIdr < 0) {
    return errResult("VALIDATION", "Harga paket tidak valid.");
  }
  if (input.durationUnit !== "day" && input.durationUnit !== "month") {
    return errResult("VALIDATION", "Satuan durasi tidak valid.");
  }
  if (
    !Number.isFinite(input.durationValue) ||
    input.durationValue < 1 ||
    !Number.isFinite(input.accountLimit) ||
    input.accountLimit < 1
  ) {
    return errResult("VALIDATION", "Durasi dan batas akun minimal 1.");
  }
  if (
    !Number.isFinite(input.renewalDiscountPercent) ||
    input.renewalDiscountPercent < 0 ||
    input.renewalDiscountPercent > 100
  ) {
    return errResult("VALIDATION", "Diskon perpanjangan harus antara 0 sampai 100%.");
  }
  if (!Number.isFinite(input.displayOrder)) {
    return errResult("VALIDATION", "Urutan tampilan tidak valid.");
  }

  const quotaSingle = normalizeQuota(input.emailQuotaSingle);
  const quotaPackage = normalizeQuota(input.emailQuotaPackage);
  if (
    (quotaSingle !== null && Number.isNaN(quotaSingle)) ||
    (quotaPackage !== null && Number.isNaN(quotaPackage))
  ) {
    return errResult("VALIDATION", "Kuota email harus berupa angka 0 atau lebih, atau kosongkan untuk tanpa batas.");
  }

  try {
    const id = await withPlatformTx(async (tx) => {
      if (input.id) {
        const { rows: existingRows } = await tx.query<{
          id: string;
          is_trial: boolean;
          archived_at: Date | null;
        }>(
          ["plans"],
          `select id, is_trial, archived_at from plans where id = $1 for update`,
          [input.id]
        );
        const existing = existingRows[0];
        if (!existing) {
          throw new Error("Paket tidak ditemukan.");
        }
        if (existing.is_trial) {
          throw new Error("Paket Trial tidak dapat diubah.");
        }
        if (existing.archived_at !== null) {
          throw new Error(
            "Paket terarsip tidak dapat diubah. Pulihkan paket terlebih dahulu."
          );
        }

        const { rows } = await tx.query<{ id: string }>(
          ["plans"],
          `update plans
           set
             name = $1,
             price_idr = $2,
             duration_unit = $3,
             duration_value = $4,
             account_limit = $5,
             feature_package_print = $6,
             feature_email_send = $7,
             email_quota_single = $8,
             email_quota_package = $9,
             renewal_discount_percent = $10,
             display_order = $11,
             visible_on_landing = $12,
             updated_at = now()
           where id = $13
           returning id`,
          [
            input.name.trim(),
            Math.max(0, Math.floor(input.priceIdr)),
            input.durationUnit,
            Math.floor(input.durationValue),
            Math.floor(input.accountLimit),
            input.featurePackagePrint,
            input.featureEmailSend,
            quotaSingle,
            quotaPackage,
            input.renewalDiscountPercent,
            Math.floor(input.displayOrder),
            input.visibleOnLanding,
            input.id,
          ]
        );
        return rows[0].id;
      }

      const { rows } = await tx.query<{ id: string }>(
        ["plans"],
        `insert into plans (
           name, price_idr, duration_unit, duration_value, account_limit,
           feature_package_print, feature_email_send, email_quota_single, email_quota_package,
           renewal_discount_percent, display_order, visible_on_landing
         )
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         returning id`,
        [
          input.name.trim(),
          Math.max(0, Math.floor(input.priceIdr)),
          input.durationUnit,
          Math.floor(input.durationValue),
          Math.floor(input.accountLimit),
          input.featurePackagePrint,
          input.featureEmailSend,
          quotaSingle,
          quotaPackage,
          input.renewalDiscountPercent,
          Math.floor(input.displayOrder),
          input.visibleOnLanding,
        ]
      );
      return rows[0].id;
    });

    revalidatePlanPaths();
    return okResult({ id });
  } catch (err) {
    return errResult(
      "UNKNOWN",
      err instanceof Error ? err.message : "Gagal menyimpan paket."
    );
  }
}

export async function deleteOrArchivePlanAction(
  planId: string
): Promise<ActionResult<{ mode: "deleted" | "archived" }>> {
  await requireSuperAdmin();

  if (!planId) {
    return errResult("VALIDATION", "ID paket tidak valid.");
  }

  try {
    const mode = await withPlatformTx(async (tx) => {
      const { rows: existingRows } = await tx.query<{
        id: string;
        is_trial: boolean;
        archived_at: Date | null;
      }>(
        ["plans"],
        `select id, is_trial, archived_at from plans where id = $1 for update`,
        [planId]
      );
      const existing = existingRows[0];
      if (!existing) {
        throw new Error("Paket tidak ditemukan.");
      }
      if (existing.is_trial) {
        throw new Error("Paket Trial tidak dapat dihapus atau diarsipkan.");
      }
      if (existing.archived_at !== null) {
        throw new Error("Paket ini sudah diarsipkan.");
      }

      const { rows: usageRows } = await tx.query<{ is_in_use: boolean }>(
        ["subscriptions", "payment_submissions"],
        `select (
           exists (select 1 from subscriptions where plan_id = $1)
           or exists (select 1 from payment_submissions where plan_id = $1)
         ) as is_in_use`,
        [planId]
      );

      if (usageRows[0]?.is_in_use) {
        await tx.query(
          ["plans"],
          `update plans
           set
             archived_at = now(),
             visible_on_landing = false,
             updated_at = now()
           where id = $1`,
          [planId]
        );
        return "archived" as const;
      }

      await tx.query(["plans"], `delete from plans where id = $1`, [planId]);
      return "deleted" as const;
    });

    revalidatePlanPaths();
    return okResult({ mode });
  } catch (err) {
    return errResult(
      "UNKNOWN",
      err instanceof Error ? err.message : "Gagal menghapus atau mengarsipkan paket."
    );
  }
}

export async function restorePlanAction(
  planId: string
): Promise<ActionResult<{ id: string }>> {
  await requireSuperAdmin();

  if (!planId) {
    return errResult("VALIDATION", "ID paket tidak valid.");
  }

  try {
    const id = await withPlatformTx(async (tx) => {
      const { rows: existingRows } = await tx.query<{
        id: string;
        is_trial: boolean;
        archived_at: Date | null;
      }>(
        ["plans"],
        `select id, is_trial, archived_at from plans where id = $1 for update`,
        [planId]
      );
      const existing = existingRows[0];
      if (!existing) {
        throw new Error("Paket tidak ditemukan.");
      }
      if (existing.is_trial) {
        throw new Error("Paket Trial tidak dapat dipulihkan.");
      }
      if (existing.archived_at === null) {
        throw new Error("Paket ini sudah aktif.");
      }

      const { rows } = await tx.query<{ id: string }>(
        ["plans"],
        `update plans
         set
           archived_at = null,
           updated_at = now()
         where id = $1
         returning id`,
        [planId]
      );
      return rows[0].id;
    });

    revalidatePlanPaths();
    return okResult({ id });
  } catch (err) {
    return errResult(
      "UNKNOWN",
      err instanceof Error ? err.message : "Gagal memulihkan paket."
    );
  }
}

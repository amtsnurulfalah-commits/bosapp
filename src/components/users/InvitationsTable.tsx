"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/toast-host";
import type { TenantInvitationRecord } from "@/lib/db/repositories/tenant";
import { cancelInvitationAction } from "@/app/app/pengguna/actions";

const STATUS_BADGE: Record<
  TenantInvitationRecord["status"],
  { label: string; className: string }
> = {
  pending: { label: "Menunggu", className: "bg-warning-light text-warning-700" },
  used: { label: "Bergabung", className: "bg-success-light text-success-700" },
  cancelled: { label: "Dibatalkan", className: "bg-neutral-100 text-neutral-600" },
};

export function InvitationsTable({
  invitations,
}: {
  invitations: TenantInvitationRecord[];
}) {
  const { showToast } = useToast();
  const [target, setTarget] = useState<TenantInvitationRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCancel = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const res = await cancelInvitationAction(target.id);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `Undangan untuk ${target.email} dibatalkan. Slot akun telah dibebaskan.`,
        "info"
      );
      setTarget(null);
    } catch {
      showToast("Gagal membatalkan undangan.", "error");
    } finally {
      setBusy(false);
    }
  };

  if (invitations.length === 0) {
    return (
      <p className="text-sm text-neutral-500 text-center py-6">
        Belum ada riwayat undangan pengguna.
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-neutral-50 border-y border-neutral-200 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Peran</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {invitations.map((inv) => {
              const badge = STATUS_BADGE[inv.status];
              return (
                <tr key={inv.id} className="hover:bg-neutral-50/70">
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    {inv.email}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {inv.role === "school_admin" ? "Admin Sekolah" : "Staf Sekolah"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {inv.status === "pending" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setTarget(inv)}
                        className="!text-error hover:!bg-error-light/60"
                      >
                        Batalkan
                      </Button>
                    ) : (
                      <span className="text-xs text-neutral-400">&mdash;</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={handleCancel}
        danger
        loading={busy}
        title="Batalkan undangan ini?"
        message={`Undangan untuk ${target?.email} akan dibatalkan dan slot batas akun paket akan kembali tersedia.`}
        confirmLabel="Ya, Batalkan"
      />
    </>
  );
}

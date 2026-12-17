"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/toast-host";
import type { TenantInvitationRecord } from "@/lib/db/repositories/tenant";
import {
  cancelInvitationAction,
  resendInvitationAction,
} from "@/app/app/pengguna/actions";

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
  const [resendingId, setResendingId] = useState<string | null>(null);

  const handleResend = async (inv: TenantInvitationRecord) => {
    if (resendingId) return;
    setResendingId(inv.id);
    try {
      const res = await resendInvitationAction(inv.id);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(`Email undangan berhasil dikirim ulang ke ${inv.email}.`, "success");
    } catch {
      showToast("Gagal mengirim ulang email undangan.", "error");
    } finally {
      setResendingId(null);
    }
  };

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
      {/* Tampilan Kartu Mobile — nol horizontal overflow */}
      <div className="md:hidden divide-y divide-neutral-100">
        {invitations.map((inv) => {
          const badge = STATUS_BADGE[inv.status];
          return (
            <div key={inv.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-neutral-900 break-all">
                    {inv.email}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {inv.role === "school_admin" ? "Admin Sekolah" : "Staf Sekolah"}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              {inv.status === "pending" && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    loading={resendingId === inv.id}
                    loadingLabel="Mengirim..."
                    disabled={Boolean(resendingId && resendingId !== inv.id)}
                    onClick={() => handleResend(inv)}
                  >
                    Kirim Ulang
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    fullWidth
                    disabled={resendingId === inv.id}
                    onClick={() => setTarget(inv)}
                    className="!text-error border border-error/20 hover:!bg-error-light/60"
                  >
                    Batalkan
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tampilan Tabel Desktop */}
      <div className="hidden md:block overflow-x-auto">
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
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={resendingId === inv.id}
                          loadingLabel="Mengirim..."
                          disabled={Boolean(resendingId && resendingId !== inv.id)}
                          onClick={() => handleResend(inv)}
                        >
                          Kirim Ulang
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={resendingId === inv.id}
                          onClick={() => setTarget(inv)}
                          className="!text-error hover:!bg-error-light/60"
                        >
                          Batalkan
                        </Button>
                      </div>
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

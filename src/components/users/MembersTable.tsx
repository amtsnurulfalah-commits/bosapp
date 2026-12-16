"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/toast-host";
import type { TenantMemberRecord } from "@/lib/db/repositories/tenant";
import { toggleMemberStatusAction } from "@/app/app/pengguna/actions";

export interface MembersTableProps {
  members: TenantMemberRecord[];
  currentUserId: string;
}

export function MembersTable({ members, currentUserId }: MembersTableProps) {
  const { showToast } = useToast();
  const [target, setTarget] = useState<TenantMemberRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (!target) return;
    const nextStatus = target.status === "active" ? "disabled" : "active";
    setBusy(true);
    try {
      const res = await toggleMemberStatusAction(target.id, nextStatus);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        nextStatus === "disabled"
          ? `Akun ${target.userEmail || target.userName} berhasil dinonaktifkan.`
          : `Akun ${target.userEmail || target.userName} berhasil diaktifkan kembali.`,
        "success"
      );
      setTarget(null);
    } catch {
      showToast("Gagal memperbarui status anggota.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-neutral-50 border-y border-neutral-200 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <tr>
              <th className="px-4 py-3">Nama &amp; Email</th>
              <th className="px-4 py-3">Peran</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {members.map((m) => {
              const isSelf = m.userId === currentUserId;
              const canToggle = !isSelf && m.role === "school_staff";
              return (
                <tr key={m.id} className="hover:bg-neutral-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-neutral-900">
                      {m.userName || "Pengguna"}{" "}
                      {isSelf && (
                        <span className="ml-1 text-[11px] font-semibold text-primary">
                          (Anda)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-neutral-500">{m.userEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-light text-primary-700">
                      {m.role === "school_admin" ? "Admin Sekolah" : "Staf Sekolah"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        m.status === "active"
                          ? "bg-success-light text-success-700"
                          : "bg-error-light text-error-700"
                      }`}
                    >
                      {m.status === "active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canToggle ? (
                      <Button
                        variant={m.status === "active" ? "danger" : "secondary"}
                        size="sm"
                        onClick={() => setTarget(m)}
                      >
                        {m.status === "active" ? "Nonaktifkan" : "Aktifkan"}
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
        onConfirm={handleConfirm}
        danger={target?.status === "active"}
        loading={busy}
        title={
          target?.status === "active"
            ? "Nonaktifkan akun staf ini?"
            : "Aktifkan kembali akun staf ini?"
        }
        message={
          target?.status === "active"
            ? `Akun ${target.userEmail} tidak akan dapat masuk ke aplikasi. Catatan: menonaktifkan akun tidak membebaskan slot batas paket.`
            : `Akun ${target?.userEmail} akan dapat kembali masuk dan mengelola dokumen sekolah.`
        }
        confirmLabel={target?.status === "active" ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
      />
    </>
  );
}

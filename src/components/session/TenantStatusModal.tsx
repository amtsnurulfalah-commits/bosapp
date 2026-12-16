"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { IconAlertTriangle } from "@/components/ui/Icons";
import type { EffectiveTenantStatus } from "@/lib/tenant-state";

export interface TenantStatusModalProps {
  status: EffectiveTenantStatus;
  reasonMessage: string | null;
}

/**
 * Modal popup profesional untuk status read-only (`expired` / `suspended`)
 * pada Admin Sekolah sesuai §10.3 & §4.5.
 */
export function TenantStatusModal({
  status,
  reasonMessage,
}: TenantStatusModalProps) {
  const titleId = useId();
  const isInactive = status === "expired" || status === "suspended";
  const [open, setOpen] = useState(isInactive);

  if (!isInactive) return null;

  const isSuspended = status === "suspended";

  return (
    <Modal open={open} onClose={() => setOpen(false)} titleId={titleId}>
      <div className="p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center ${
              isSuspended
                ? "bg-error-light text-error"
                : "bg-warning-light text-warning-700"
            }`}
          >
            <IconAlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 id={titleId} className="text-base font-bold text-neutral-900">
              {isSuspended
                ? "Akun Sekolah Sedang Ditangguhkan"
                : "Masa Langganan / Trial Telah Berakhir"}
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">
              {reasonMessage ||
                "Akses saat ini berada dalam mode hanya-baca. Anda tetap dapat melihat seluruh dokumen, namun aksi simpan, cetak, dan kirim email terkunci sementara."}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Lihat Dokumen (Hanya-Baca)
          </Button>
          {!isSuspended && (
            <Link
              href="/app/langgananku"
              onClick={() => setOpen(false)}
              className="btn-primary-grad px-4 py-2 text-sm font-semibold text-white rounded-xl"
            >
              Buka Langgananku
            </Link>
          )}
        </div>
      </div>
    </Modal>
  );
}

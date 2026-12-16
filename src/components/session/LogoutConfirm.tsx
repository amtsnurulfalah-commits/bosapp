"use client";

import React, { useEffect, useState } from "react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { formatSessionRemainingLong } from "./SessionMeter";

export interface LogoutConfirmProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  userName: string;
  userRoleLabel: string;
  expiresAtIso: string;
  loading?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function LogoutConfirm({
  open,
  onClose,
  onConfirm,
  userName,
  userRoleLabel,
  expiresAtIso,
  loading = false,
}: LogoutConfirmProps) {
  const [remaining, setRemaining] = useState<number>(() =>
    Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    if (!open) return;
    const update = () => {
      setRemaining(
        Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000))
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [open, expiresAtIso]);

  return (
    <ConfirmModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Keluar dari aplikasi?"
      message="Pastikan seluruh perubahan dokumen atau pengaturan telah tersimpan sebelum Anda mengakhiri sesi."
      confirmLabel="Ya, Keluar"
      cancelLabel="Batal"
      danger
      loading={loading}
    >
      <div className="flex items-center gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80">
        <div className="w-10 h-10 rounded-full bg-gradient-primary text-white font-semibold text-sm flex items-center justify-center shrink-0">
          {getInitials(userName)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-neutral-900 truncate">{userName}</p>
          <p className="text-xs text-neutral-500">
            {userRoleLabel} &middot; Sisa sesi{" "}
            <span className="font-medium text-neutral-700 tabular-nums">
              {formatSessionRemainingLong(remaining)}
            </span>
          </p>
        </div>
      </div>
    </ConfirmModal>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { IconLogout } from "@/components/ui/Icons";
import { SessionMeter } from "@/components/session/SessionMeter";
import { LogoutConfirm } from "@/components/session/LogoutConfirm";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast-host";

export interface ProfileCardProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  expiresAtIso: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfileCard({
  userName,
  userEmail,
  roleLabel,
  expiresAtIso,
}: ProfileCardProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      showToast("Anda telah keluar dari BOSAPP.", "info");
      router.replace("/masuk");
      router.refresh();
    } catch {
      showToast("Gagal keluar. Silakan coba lagi.", "error");
    } finally {
      setSigningOut(false);
      setConfirmOpen(false);
    }
  };

  const handleExpired = () => {
    router.replace("/masuk?reason=expired");
  };

  return (
    <>
      <div
        id="nav-profile"
        className="p-3.5 rounded-2xl bg-neutral-50/90 border border-neutral-200/80"
      >
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-full bg-gradient-primary text-white text-xs font-bold flex items-center justify-center shadow-sm">
              {getInitials(userName)}
            </div>
            <span
              title="Sesi aktif"
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-success ring-2 ring-white"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-neutral-900 truncate" title={userEmail}>
              {userName}
            </p>
            <p className="text-[11px] text-neutral-500 truncate">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            title="Keluar"
            aria-label="Keluar dari aplikasi"
            className="p-2 rounded-xl text-neutral-400 hover:text-error hover:bg-error-light/70 transition-colors"
          >
            <IconLogout className="w-4 h-4" />
          </button>
        </div>

        <SessionMeter expiresAtIso={expiresAtIso} onExpired={handleExpired} />
      </div>

      <LogoutConfirm
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleLogout}
        userName={userName}
        userRoleLabel={roleLabel}
        expiresAtIso={expiresAtIso}
        loading={signingOut}
      />
    </>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconChevronDown, IconLogout } from "@/components/ui/Icons";
import { SessionMeter } from "@/components/session/SessionMeter";
import { LogoutConfirm } from "@/components/session/LogoutConfirm";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast-host";

export interface UserMenuDropdownProps {
  userName: string;
  userEmail: string;
  userImage?: string | null;
  roleLabel: string;
  expiresAtIso: string;
  variant?: "tenant" | "admin";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserMenuDropdown({
  userName,
  userEmail,
  userImage,
  roleLabel,
  expiresAtIso,
  variant = "tenant",
}: UserMenuDropdownProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [userImage]);

  const handleExpired = () => {
    router.replace("/masuk?reason=expired");
  };

  // Watcher sesi tetap aktif di latar belakang meskipun dropdown tertutup
  useEffect(() => {
    const expiryMs = new Date(expiresAtIso).getTime();
    if (!Number.isFinite(expiryMs)) return;

    let expiredNotified = false;
    const checkExpiry = () => {
      const remainingMs = expiryMs - Date.now();
      if (remainingMs <= 0 && !expiredNotified) {
        expiredNotified = true;
        handleExpired();
      }
    };
    checkExpiry();
    const timer = setInterval(checkExpiry, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAtIso]);

  // Tutup dropdown saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      showToast("Anda telah keluar dari aplikasi.", "info");
      router.replace("/masuk");
      router.refresh();
    } catch {
      showToast("Gagal keluar. Silakan coba lagi.", "error");
    } finally {
      setSigningOut(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <div ref={containerRef} id="nav-profile" className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Menu akun pengguna"
          className="flex items-center gap-2.5 pl-1.5 pr-2 sm:pr-2.5 py-1.5 rounded-xl border border-neutral-200/80 bg-white/90 hover:bg-neutral-50 hover:border-neutral-300/90 transition-all shadow-sm"
        >
          <div className="relative shrink-0">
            {userImage && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={userImage}
                alt={userName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-neutral-200"
              />
            ) : (
              <div
                className={`w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shadow-sm ${
                  variant === "admin"
                    ? "bg-gradient-to-br from-slate-800 to-indigo-600"
                    : "bg-gradient-primary"
                }`}
              >
                {getInitials(userName)}
              </div>
            )}
            <span
              title="Sesi aktif"
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-success ring-2 ring-white"
            />
          </div>
          <div className="hidden sm:block text-left min-w-0 max-w-[145px]">
            <p className="text-xs font-semibold text-neutral-900 truncate leading-tight">
              {userName}
            </p>
            <p className="text-[11px] text-neutral-500 truncate leading-tight mt-0.5">
              {roleLabel}
            </p>
          </div>
          <IconChevronDown
            className={`hidden sm:block w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-[min(calc(100vw-2rem),20rem)] rounded-2xl bg-white border border-neutral-200/90 shadow-lg p-4 z-50 animate-scale-in origin-top-right"
          >
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                {userImage && !avatarFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={userImage}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-10 h-10 rounded-full object-cover ring-1 ring-neutral-200"
                  />
                ) : (
                  <div
                    className={`w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center shadow-sm ${
                      variant === "admin"
                        ? "bg-gradient-to-br from-slate-800 to-indigo-600"
                        : "bg-gradient-primary"
                    }`}
                  >
                    {getInitials(userName)}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-success ring-2 ring-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-neutral-900 truncate">
                  {userName}
                </p>
                <p className="text-xs text-neutral-500 truncate" title={userEmail}>
                  {userEmail}
                </p>
                <span
                  className={`inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    variant === "admin"
                      ? "bg-slate-900 text-slate-100"
                      : "bg-primary-light text-primary-700"
                  }`}
                >
                  {roleLabel}
                </span>
              </div>
            </div>

            <SessionMeter expiresAtIso={expiresAtIso} onExpired={handleExpired} />

            <div className="mt-3 pt-3 border-t border-neutral-100">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-error hover:bg-error-light/80 transition-colors"
              >
                <IconLogout className="w-4 h-4" />
                <span>Keluar dari Aplikasi</span>
              </button>
            </div>
          </div>
        )}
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

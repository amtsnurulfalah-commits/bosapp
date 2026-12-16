"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { IconArrowLeft } from "@/components/ui/Icons";

export interface LegalBackButtonProps {
  safeFrom: string | null;
}

export function LegalBackButton({ safeFrom }: LegalBackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    // 1. Jika dibuka di tab baru dari aplikasi, fokuskan tab sebelumnya lalu tutup tab ini
    try {
      if (typeof window !== "undefined" && window.opener && !window.opener.closed) {
        try {
          window.opener.focus();
        } catch {
          // Abaikan jika browser membatasi focus lintas tab
        }
        window.close();
        // Jika browser memblokir window.close(), lanjut ke fallback setelah jeda singkat
        window.setTimeout(() => {
          if (!window.closed) {
            if (safeFrom) {
              router.push(safeFrom);
            } else if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/");
            }
          }
        }, 120);
        return;
      }
    } catch {
      // Lanjut ke fallback navigasi langsung
    }

    // 2. Fallback: kembali ke halaman asal (?from=) atau riwayat/beranda
    if (safeFrom) {
      router.push(safeFrom);
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:text-primary hover:border-primary/40 hover:bg-primary-light/40 text-xs sm:text-sm font-semibold transition-all shadow-sm"
    >
      <IconArrowLeft className="w-4 h-4 shrink-0" />
      <span>Kembali</span>
    </button>
  );
}

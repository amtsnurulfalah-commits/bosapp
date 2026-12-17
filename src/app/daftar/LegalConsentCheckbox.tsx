"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { FieldError } from "@/components/ui/Field";

export const LEGAL_CONSENT_STORAGE_KEY = "bosapp.daftar.legal_accepted";
export const DAFTAR_DRAFT_STORAGE_KEY = "bosapp.daftar.form_draft";

export function readStoredLegalConsent(): boolean {
  try {
    return window.sessionStorage.getItem(LEGAL_CONSENT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeStoredLegalConsent(accepted: boolean): void {
  try {
    if (accepted) {
      window.sessionStorage.setItem(LEGAL_CONSENT_STORAGE_KEY, "1");
    } else {
      window.sessionStorage.removeItem(LEGAL_CONSENT_STORAGE_KEY);
    }
  } catch {
    // Abaikan bila storage tidak tersedia (mode privat terbatas)
  }
}

export function clearDaftarSessionStorage(): void {
  try {
    window.sessionStorage.removeItem(LEGAL_CONSENT_STORAGE_KEY);
    window.sessionStorage.removeItem(DAFTAR_DRAFT_STORAGE_KEY);
  } catch {
    // Abaikan bila storage tidak tersedia
  }
}

export interface LegalConsentCheckboxProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  disabled?: boolean;
}

export function LegalConsentCheckbox({
  id,
  checked,
  onChange,
  error,
  inputRef,
  disabled = false,
}: LegalConsentCheckboxProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <div
        className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
          error
            ? "border-error/60 bg-error-light/30"
            : checked
              ? "border-primary/35 bg-primary-light/40"
              : "border-neutral-200 bg-neutral-50/70 hover:border-neutral-300"
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 h-5 w-5 rounded border-neutral-300 text-primary focus:ring-2 focus:ring-primary/30 cursor-pointer shrink-0 disabled:cursor-not-allowed"
        />
        <label
          htmlFor={id}
          className="text-xs sm:text-sm text-neutral-700 leading-relaxed select-none cursor-pointer"
        >
          Saya telah membaca, memahami, dan menyetujui{" "}
          <Link
            href="/syarat-ketentuan?from=/daftar"
            onClick={(e) => e.stopPropagation()}
            className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:text-primary-700 hover:decoration-primary transition-colors"
          >
            Syarat &amp; Ketentuan
          </Link>
          ,{" "}
          <Link
            href="/kebijakan-privasi?from=/daftar"
            onClick={(e) => e.stopPropagation()}
            className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:text-primary-700 hover:decoration-primary transition-colors"
          >
            Kebijakan Privasi
          </Link>
          , serta{" "}
          <Link
            href="/keamanan-data?from=/daftar"
            onClick={(e) => e.stopPropagation()}
            className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:text-primary-700 hover:decoration-primary transition-colors"
          >
            Keamanan Data
          </Link>{" "}
          BOSAPP. <span className="text-error font-semibold">*</span>
        </label>
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}

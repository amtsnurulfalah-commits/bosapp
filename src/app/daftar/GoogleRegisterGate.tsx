"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleSignInButton } from "@/app/masuk/GoogleSignInButton";
import { useToast } from "@/components/ui/toast-host";
import {
  LegalConsentCheckbox,
  readStoredLegalConsent,
  writeStoredLegalConsent,
} from "./LegalConsentCheckbox";

const CONSENT_REQUIRED_MESSAGE =
  "Silakan centang persetujuan Syarat & Ketentuan, Kebijakan Privasi, serta Keamanan Data BOSAPP sebelum melanjutkan.";

export function GoogleRegisterGate() {
  const { showToast } = useToast();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (readStoredLegalConsent()) {
      setAccepted(true);
    }
  }, []);

  const handleToggle = (next: boolean) => {
    setAccepted(next);
    writeStoredLegalConsent(next);
    if (next) {
      setError(undefined);
    }
  };

  const handleBeforeSignIn = () => {
    if (!accepted) {
      setError(CONSENT_REQUIRED_MESSAGE);
      showToast(CONSENT_REQUIRED_MESSAGE, "error");
      checkboxRef.current?.focus();
      return false;
    }
    writeStoredLegalConsent(true);
    return true;
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-600 leading-relaxed">
        Masuk terlebih dahulu menggunakan akun Google yang akan menjadi{" "}
        <strong>Admin Sekolah</strong>. Satu email Google hanya dapat terikat
        pada satu satuan pendidikan.
      </p>

      <LegalConsentCheckbox
        id="daftar-oauth-legal-consent"
        checked={accepted}
        onChange={handleToggle}
        error={error}
        inputRef={checkboxRef}
      />

      <GoogleSignInButton
        callbackURL="/daftar"
        onBeforeSignIn={handleBeforeSignIn}
      />
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconAlertTriangle, IconGoogle } from "@/components/ui/Icons";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast-host";

export interface GoogleSignInButtonProps {
  callbackURL?: string;
  errorCallbackURL?: string;
  onBeforeSignIn?: () => boolean;
  label?: string;
}

const DEFAULT_ERROR_MESSAGE =
  "Gagal memulai proses masuk Google. Silakan coba lagi.";

export function GoogleSignInButton({
  callbackURL,
  errorCallbackURL = "/masuk?error=oauth_failed",
  onBeforeSignIn,
  label = "Masuk dengan Google",
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const { showToast } = useToast();

  // Reset state saat halaman dipulihkan dari bfcache (tombol Back browser)
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        inFlightRef.current = false;
        setLoading(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const handleSignIn = async () => {
    if (inFlightRef.current || loading) {
      return;
    }
    if (onBeforeSignIn && !onBeforeSignIn()) {
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    setErrorMessage(null);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackURL || "/app/dashboard",
        errorCallbackURL,
      });

      if (result && typeof result === "object" && "error" in result && result.error) {
        const status = (result.error as { status?: number }).status;
        const message =
          status === 401 || status === 403
            ? "Akses autentikasi ditolak. Silakan muat ulang halaman dan coba lagi."
            : DEFAULT_ERROR_MESSAGE;
        setErrorMessage(message);
        showToast(message, "error");
        inFlightRef.current = false;
        setLoading(false);
        return;
      }

      // Jika Better Auth mengembalikan URL tanpa auto-redirect
      const redirectUrl =
        result &&
        typeof result === "object" &&
        "data" in result &&
        result.data &&
        typeof result.data === "object" &&
        "url" in result.data &&
        typeof result.data.url === "string"
          ? result.data.url
          : null;

      if (
        redirectUrl &&
        result &&
        typeof result === "object" &&
        "data" in result &&
        result.data &&
        typeof result.data === "object" &&
        "redirect" in result.data &&
        result.data.redirect === false
      ) {
        window.location.assign(redirectUrl);
      }
    } catch {
      setErrorMessage(DEFAULT_ERROR_MESSAGE);
      showToast(DEFAULT_ERROR_MESSAGE, "error");
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        loading={loading}
        loadingLabel="Mengalihkan ke Google..."
        onClick={handleSignIn}
        aria-busy={loading}
        className="!min-h-[48px] !py-3.5 !border-neutral-300 hover:!border-primary/50 hover:!bg-primary-50/40 focus-visible:!ring-2 focus-visible:!ring-primary/30"
      >
        <span className="inline-flex items-center justify-center gap-3">
          <IconGoogle className="w-5 h-5 shrink-0" />
          <span className="font-semibold text-neutral-800">{label}</span>
        </span>
      </Button>

      {errorMessage && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-error-light/80 border border-error/25 text-error-700 text-xs flex items-start gap-2"
        >
          <IconAlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}

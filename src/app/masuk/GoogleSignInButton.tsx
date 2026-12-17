"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconGoogle } from "@/components/ui/Icons";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast-host";

export function GoogleSignInButton({
  callbackURL,
  onBeforeSignIn,
}: {
  callbackURL?: string;
  onBeforeSignIn?: () => boolean;
}) {
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleSignIn = async () => {
    if (onBeforeSignIn && !onBeforeSignIn()) {
      return;
    }
    setLoading(true);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackURL || "/app/dashboard",
      });
    } catch {
      showToast("Gagal memulai proses masuk Google. Silakan coba lagi.", "error");
      setLoading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="lg"
      fullWidth
      loading={loading}
      loadingLabel="Mengalihkan ke Google..."
      onClick={handleSignIn}
      className="!py-3.5 !border-neutral-300 hover:!border-primary/40"
    >
      <span className="inline-flex items-center gap-3">
        {!loading && <IconGoogle className="w-5 h-5" />}
        <span>Masuk dengan Google</span>
      </span>
    </Button>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast-host";

export function SignOutButton() {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await authClient.signOut();
      showToast("Anda telah keluar dari BOSAPP.", "info");
      router.replace("/masuk");
      router.refresh();
    } catch {
      showToast("Gagal keluar. Silakan coba lagi.", "error");
      setLoading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      fullWidth
      loading={loading}
      loadingLabel="Keluar..."
      onClick={handleSignOut}
    >
      Keluar
    </Button>
  );
}

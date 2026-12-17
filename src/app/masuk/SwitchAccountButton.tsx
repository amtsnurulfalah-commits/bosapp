"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { IconLogout } from "@/components/ui/Icons";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast-host";

export function SwitchAccountButton() {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);

  const handleSignOut = async () => {
    if (inFlightRef.current || loading) {
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      const result = await authClient.signOut();
      if (result && typeof result === "object" && "error" in result && result.error) {
        throw new Error("sign_out_failed");
      }
      showToast("Sesi telah ditutup. Silakan masuk dengan akun lain.", "info");
      router.replace("/masuk");
      router.refresh();
    } catch {
      showToast("Gagal keluar dari sesi saat ini. Silakan coba lagi.", "error");
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="lg"
      fullWidth
      loading={loading}
      loadingLabel="Mengakhiri sesi..."
      onClick={handleSignOut}
      aria-busy={loading}
      className="!min-h-[48px] !py-3 !border-neutral-300 hover:!border-error/40 hover:!text-error-700 hover:!bg-error-light/40"
    >
      <span className="inline-flex items-center justify-center gap-2.5">
        <IconLogout className="w-4 h-4 shrink-0" />
        <span className="font-semibold">Keluar &amp; Ganti Akun Google</span>
      </span>
    </Button>
  );
}

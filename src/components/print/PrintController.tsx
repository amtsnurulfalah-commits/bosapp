"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast-host";

export interface PrintControllerProps {
  documentId: string;
  singleContainerId: string;
  packageContainerId?: string;
  showPackageButton: boolean;
  canPrintPackage: boolean;
  isReadOnly: boolean;
  packageCount?: number;
}

export function PrintController({
  documentId,
  singleContainerId,
  packageContainerId,
  showPackageButton,
  canPrintPackage,
  isReadOnly,
  packageCount = 1,
}: PrintControllerProps) {
  const { showToast } = useToast();
  const busyRef = useRef(false);
  const [printingKind, setPrintingKind] = useState<"single" | "package" | null>(null);

  const executePrint = async (kind: "single" | "package") => {
    if (busyRef.current) return;
    busyRef.current = true;
    setPrintingKind(kind);

    try {
      const resp = await fetch("/api/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, documentId }),
      });

      const json = (await resp.json().catch(() => null)) as
        | { ok: true; data: { allowed: true; trialRemaining?: number } }
        | { ok: false; error: { message: string } }
        | null;

      if (!resp.ok || !json?.ok) {
        showToast(
          json && !json.ok
            ? json.error.message
            : "Gagal memulai cetak dokumen.",
          "error"
        );
        busyRef.current = false;
        setPrintingKind(null);
        return;
      }

      if (typeof json.data.trialRemaining === "number") {
        showToast(
          `Sisa kuota cetak trial: ${json.data.trialRemaining} kali lagi.`,
          "info"
        );
      }

      const targetId = kind === "package" ? packageContainerId : singleContainerId;
      const sourceEl = targetId ? document.getElementById(targetId) : null;
      const printRoot = document.getElementById("print-root");

      if (!sourceEl || !printRoot) {
        showToast("Area pratinjau cetak tidak ditemukan.", "error");
        busyRef.current = false;
        setPrintingKind(null);
        return;
      }

      printRoot.innerHTML = sourceEl.innerHTML;
      document.body.classList.add("printing");

      const cleanup = () => {
        document.body.classList.remove("printing");
        printRoot.innerHTML = "";
        busyRef.current = false;
        setPrintingKind(null);
        window.removeEventListener("afterprint", cleanup);
      };

      window.addEventListener("afterprint", cleanup, { once: true });

      // Beri satu frame agar DOM #print-root ter-render sebelum dialog cetak muncul
      requestAnimationFrame(() => {
        window.print();
        // Fallback cleanup apabila browser tidak menembakkan afterprint
        setTimeout(() => {
          if (busyRef.current) cleanup();
        }, 1500);
      });
    } catch {
      showToast("Terjadi gangguan jaringan saat menyiapkan cetak.", "error");
      busyRef.current = false;
      setPrintingKind(null);
    }
  };

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Button
        onClick={() => void executePrint("single")}
        loading={printingKind === "single"}
        loadingLabel="Menyiapkan..."
        disabled={isReadOnly || printingKind !== null}
      >
        Cetak
      </Button>

      {showPackageButton && (
        <Button
          variant="secondary"
          onClick={() => void executePrint("package")}
          loading={printingKind === "package"}
          loadingLabel="Menyusun Paket..."
          disabled={isReadOnly || !canPrintPackage || printingKind !== null}
          title={
            canPrintPackage
              ? `Cetak seluruh rantai (${packageCount} dokumen)`
              : "Cetak Paket hanya aktif pada paket berbayar yang mendukung fitur ini"
          }
        >
          Cetak Paket ({packageCount})
        </Button>
      )}
    </div>
  );
}

import type { DocumentRecord } from "@/lib/documents/queries";
import { buildDocumentPackageFromDocs } from "@/lib/documents/related";
import type { TenantState } from "@/lib/tenant-state";

export interface PrintPackageResult {
  docs: DocumentRecord[];
  isFallbackSingle: boolean;
}

/**
 * Menyusun rantai dokumen untuk Cetak Paket (titik masuk PO atau Kuitansi) [seksi 8.6].
 * Fallback dokumen tunggal apabila tidak ada PO terkait.
 */
export function assemblePrintPackage(
  allDocs: readonly DocumentRecord[],
  entryDocId: string
): PrintPackageResult {
  const ordered = buildDocumentPackageFromDocs(allDocs, entryDocId);
  return {
    docs: ordered,
    isFallbackSingle: ordered.length <= 1,
  };
}

export interface PrintPermissionCheck {
  allowed: boolean;
  reason?: string;
}

/**
 * Mengevaluasi izin cetak (tunggal maupun paket) sesuai status tenant & batas trial 3x [E25][E28].
 */
export function evaluatePrintPermission(
  state: TenantState,
  kind: "single" | "package"
): PrintPermissionCheck {
  if (state.isReadOnly) {
    return {
      allowed: false,
      reason:
        state.reasonMessage ||
        "Akun sekolah dalam mode hanya-baca. Aktifkan paket berbayar di Langgananku untuk mencetak dokumen.",
    };
  }

  if (kind === "package") {
    if (!state.canPrintPackage) {
      return {
        allowed: false,
        reason:
          state.status === "trial"
            ? "Fitur Cetak Paket tidak tersedia selama masa coba gratis. Aktifkan paket berbayar di Langgananku."
            : "Paket langganan Anda saat ini tidak menyertakan fitur Cetak Paket.",
      };
    }
    return { allowed: true };
  }

  // kind === "single"
  if (state.status === "trial" && state.trialPrintCount >= state.trialPrintLimit) {
    return {
      allowed: false,
      reason: `Batas cetak trial (${state.trialPrintLimit} kali) telah habis. Buka menu Langgananku untuk mengaktifkan paket berbayar tanpa batas cetak.`,
    };
  }

  return { allowed: true };
}

import { withPlatformTx } from "@/lib/db/platform";
import {
  buildPaymentProofPath,
  deleteFromStorage,
  uploadToStorage,
  validateImageFile,
} from "@/lib/storage";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

/**
 * Mengunggah (atau mengunggah ulang) bukti pembayaran PNG/JPEG/JPG/WebP ≤5 MB
 * selama status pengajuan `pending_verification` [F36].
 */
export async function uploadPaymentProof(
  schoolId: string,
  submissionId: string,
  file: File
): Promise<ActionResult<{ proofPath: string }>> {
  let validated;
  try {
    validated = await validateImageFile(file);
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Berkas bukti pembayaran tidak valid."
    );
  }

  try {
    const { newPath, oldPath } = await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{ status: string; proof_path: string | null }>(
        ["payment_submissions"],
        `select status, proof_path
         from payment_submissions
         where id = $1 and school_id = $2
         for update`,
        [submissionId, schoolId]
      );

      const sub = rows[0];
      if (!sub) throw new Error("Pengajuan pembayaran tidak ditemukan.");
      if (sub.status !== "pending_verification") {
        throw new Error(
          "Bukti pembayaran hanya dapat diunggah saat status masih menunggu verifikasi."
        );
      }

      const nextPath = buildPaymentProofPath(schoolId, submissionId, validated.extension);
      await uploadToStorage(nextPath, validated.buffer, validated.contentType);

      await tx.query(
        ["payment_submissions"],
        `update payment_submissions
         set proof_path = $1, proof_uploaded_at = now(), updated_at = now()
         where id = $2`,
        [nextPath, submissionId]
      );

      return { newPath: nextPath, oldPath: sub.proof_path };
    });

    if (oldPath && oldPath !== newPath) {
      await deleteFromStorage(oldPath);
    }

    return okResult({ proofPath: newPath });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran."
    );
  }
}

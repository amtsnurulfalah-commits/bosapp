import { withPlatformTx } from "@/lib/db/platform";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

/**
 * Membatalkan pengajuan pembayaran milik tenant sebelum status berubah,
 * dan mengembalikan saldo tertahan secara tepat (`hold_release`) [F33][F38].
 */
export async function cancelPaymentSubmission(
  schoolId: string,
  submissionId: string
): Promise<ActionResult<{ cancelled: true }>> {
  try {
    await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{
        id: string;
        invoice_number: string;
        status: string;
        saldo_topup_used_idr: string;
        saldo_unique_used_idr: string;
      }>(
        ["payment_submissions"],
        `select id, invoice_number, status, saldo_topup_used_idr, saldo_unique_used_idr
         from payment_submissions
         where id = $1 and school_id = $2
         for update`,
        [submissionId, schoolId]
      );

      const sub = rows[0];
      if (!sub) {
        throw new Error("Pengajuan pembayaran tidak ditemukan.");
      }
      if (sub.status !== "pending_verification") {
        throw new Error(
          "Pengajuan tidak dapat dibatalkan karena statusnya sudah berubah."
        );
      }

      await tx.query(
        ["payment_submissions"],
        `update payment_submissions
         set status = 'cancelled', updated_at = now()
         where id = $1`,
        [sub.id]
      );

      const topupHeld = Number(sub.saldo_topup_used_idr);
      const uniqueHeld = Number(sub.saldo_unique_used_idr);

      if (topupHeld > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances
           set topup_balance_idr = topup_balance_idr + $1
           where school_id = $2`,
          [topupHeld, schoolId]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'topup', 'in', $2, 'hold_release', $3, $4)`,
          [schoolId, topupHeld, sub.id, `Pengembalian saldo batal ${sub.invoice_number}`]
        );
      }

      if (uniqueHeld > 0) {
        await tx.query(
          ["school_balances"],
          `update school_balances
           set unique_code_balance_idr = unique_code_balance_idr + $1
           where school_id = $2`,
          [uniqueHeld, schoolId]
        );
        await tx.query(
          ["balance_transactions"],
          `insert into balance_transactions (school_id, balance_type, direction, amount_idr, kind, submission_id, note)
           values ($1, 'unique_code', 'in', $2, 'hold_release', $3, $4)`,
          [schoolId, uniqueHeld, sub.id, `Pengembalian saldo kode unik batal ${sub.invoice_number}`]
        );
      }
    });

    return okResult({ cancelled: true });
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Gagal membatalkan pengajuan."
    );
  }
}

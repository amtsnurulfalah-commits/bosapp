import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import {
  PembayaranAdminClient,
  type AdminPaymentRow,
} from "./PembayaranAdminClient";

export const metadata: Metadata = {
  title: "Verifikasi Pembayaran",
};

export default async function AdminPembayaranPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;

  const rows = await withPlatformTx(async (tx) => {
    const conds: string[] = [];
    const params: unknown[] = [];

    if (sp.status && ["pending_verification", "approved", "rejected", "cancelled"].includes(sp.status)) {
      params.push(sp.status);
      conds.push(`ps.status = $${params.length}`);
    }
    if (sp.q?.trim()) {
      params.push(`%${sp.q.trim()}%`);
      conds.push(`(ps.invoice_number ilike $${params.length} or s.name ilike $${params.length})`);
    }
    const whereSql = conds.length ? `where ${conds.join(" and ")}` : "";

    const { rows: dbRows } = await tx.query<{
      id: string;
      invoice_number: string;
      kind: "package" | "topup" | "quota_addon";
      status: "pending_verification" | "approved" | "rejected" | "cancelled";
      school_name: string;
      total_due_idr: string;
      payment_method: "transfer" | "qris" | null;
      proof_path: string | null;
      rejection_reason: string | null;
      created_at: Date;
    }>(
      ["payment_submissions", "schools"],
      `select ps.id, ps.invoice_number, ps.kind, ps.status, s.name as school_name,
              ps.total_due_idr, ps.payment_method, ps.proof_path, ps.rejection_reason, ps.created_at
       from payment_submissions ps
       join schools s on s.id = ps.school_id
       ${whereSql}
       order by ps.created_at desc
       limit 20`,
      params
    );

    return dbRows.map<AdminPaymentRow>((r) => ({
      id: r.id,
      invoiceNumber: r.invoice_number,
      kind: r.kind,
      status: r.status,
      schoolName: r.school_name,
      totalDueIdr: Number(r.total_due_idr),
      paymentMethod: r.payment_method,
      proofPath: r.proof_path,
      rejectionReason: r.rejection_reason,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Verifikasi Pembayaran</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Nominal diterima wajib sama persis dengan total akhir (termasuk kode unik).
        </p>
      </div>
      <PembayaranAdminClient rows={rows} />
    </div>
  );
}

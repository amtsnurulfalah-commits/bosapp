import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import { TenantAdminClient, type AdminTenantRow } from "./TenantAdminClient";

export const metadata: Metadata = {
  title: "Daftar Tenant",
};

export default async function AdminTenantPage() {
  await requireSuperAdmin();

  const rows = await withPlatformTx(async (tx) => {
    type RawTenantRow = {
      id: string;
      name: string;
      npsn: string;
      status: string;
      topup_balance_idr: string | null;
      unique_code_balance_idr: string | null;
      legal_accepted_at?: Date | null;
      legal_accepted_version?: string | null;
    };

    let dbRows: RawTenantRow[];
    await tx.query(["schools"], `savepoint sp_admin_tenant_legal`);
    try {
      const res = await tx.query<RawTenantRow>(
        ["schools", "school_balances"],
        `select s.id, s.name, s.npsn, s.status,
                s.legal_accepted_at, s.legal_accepted_version,
                sb.topup_balance_idr, sb.unique_code_balance_idr
         from schools s
         left join school_balances sb on sb.school_id = s.id
         order by s.created_at desc
         limit 20`
      );
      await tx.query(["schools"], `release savepoint sp_admin_tenant_legal`);
      dbRows = res.rows;
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr?.code !== "42703") {
        throw err;
      }
      await tx.query(["schools"], `rollback to savepoint sp_admin_tenant_legal`);
      await tx.query(["schools"], `release savepoint sp_admin_tenant_legal`);
      const res = await tx.query<RawTenantRow>(
        ["schools", "school_balances"],
        `select s.id, s.name, s.npsn, s.status,
                sb.topup_balance_idr, sb.unique_code_balance_idr
         from schools s
         left join school_balances sb on sb.school_id = s.id
         order by s.created_at desc
         limit 20`
      );
      dbRows = res.rows;
    }

    return dbRows.map<AdminTenantRow>((r) => ({
      id: r.id,
      name: r.name,
      npsn: r.npsn.trim(),
      status: r.status,
      topupBalanceIdr: Number(r.topup_balance_idr ?? 0),
      uniqueBalanceIdr: Number(r.unique_code_balance_idr ?? 0),
      legalAcceptedAtIso: r.legal_accepted_at
        ? new Date(r.legal_accepted_at).toISOString()
        : null,
      legalAcceptedVersion: r.legal_accepted_version ?? null,
    }));
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Daftar Tenant</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Kelola status aktif/suspend satuan pendidikan (tanpa penghapusan permanen dan tanpa akses dokumen).
        </p>
      </div>
      <TenantAdminClient rows={rows} />
    </div>
  );
}

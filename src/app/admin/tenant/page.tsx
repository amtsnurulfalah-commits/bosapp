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
    const { rows: dbRows } = await tx.query<{
      id: string;
      name: string;
      npsn: string;
      status: string;
      topup_balance_idr: string | null;
      unique_code_balance_idr: string | null;
    }>(
      ["schools", "school_balances"],
      `select s.id, s.name, s.npsn, s.status,
              sb.topup_balance_idr, sb.unique_code_balance_idr
       from schools s
       left join school_balances sb on sb.school_id = s.id
       order by s.created_at desc
       limit 20`
    );

    return dbRows.map<AdminTenantRow>((r) => ({
      id: r.id,
      name: r.name,
      npsn: r.npsn.trim(),
      status: r.status,
      topupBalanceIdr: Number(r.topup_balance_idr ?? 0),
      uniqueBalanceIdr: Number(r.unique_code_balance_idr ?? 0),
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

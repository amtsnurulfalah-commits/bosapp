import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import { listPlans } from "@/lib/db/repositories/platform";
import { PenyesuaianAdminClient } from "./PenyesuaianAdminClient";

export const metadata: Metadata = {
  title: "Penyesuaian Manual",
};

export default async function AdminPenyesuaianPage() {
  await requireSuperAdmin();

  const [tenants, plans] = await Promise.all([
    withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{ id: string; name: string }>(
        ["schools"],
        `select id, name from schools order by name asc limit 200`
      );
      return rows;
    }),
    listPlans({ onlyLanding: false }),
  ]);

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Penyesuaian Manual</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Setiap penyesuaian langganan dan saldo tercatat pada log audit `manual_adjustments` dan mutasi saldo.
        </p>
      </div>
      <PenyesuaianAdminClient tenants={tenants} plans={plans} />
    </div>
  );
}

import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/session";
import { listPlans } from "@/lib/db/repositories/platform";
import { PaketAdminClient } from "./PaketAdminClient";

export const metadata: Metadata = {
  title: "Katalog Paket",
};

export default async function AdminPaketPage() {
  await requireSuperAdmin();
  const plans = await listPlans({ onlyLanding: false });

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Katalog Paket</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Perubahan paket langsung tercermin di Landing Page dan halaman Langgananku.
        </p>
      </div>
      <PaketAdminClient plans={plans} />
    </div>
  );
}

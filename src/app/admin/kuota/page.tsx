import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/session";
import { getPlatformSettings } from "@/lib/db/repositories/platform";
import { KuotaAdminClient } from "./KuotaAdminClient";

export const metadata: Metadata = {
  title: "Harga Kuota",
};

export default async function AdminKuotaPage() {
  await requireSuperAdmin();
  const settings = await getPlatformSettings();

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Harga Kuota Add-On</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Atur tarif per kirim dokumen tunggal dan paket dokumen secara terpisah.
        </p>
      </div>
      <KuotaAdminClient
        initialSingleIdr={settings?.addonPriceSingleIdr ?? 1000}
        initialPackageIdr={settings?.addonPricePackageIdr ?? 1500}
      />
    </div>
  );
}

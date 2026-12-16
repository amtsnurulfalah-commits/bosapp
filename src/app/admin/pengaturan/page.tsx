import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/session";
import {
  getPlatformSettings,
  listBankAccounts,
} from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";
import { PengaturanAdminClient } from "./PengaturanAdminClient";

export const metadata: Metadata = {
  title: "Pengaturan Platform",
};

export default async function AdminPengaturanPage() {
  await requireSuperAdmin();
  const [settings, banks] = await Promise.all([
    getPlatformSettings(),
    listBankAccounts({ onlyActive: false }),
  ]);

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Pengaturan Platform</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Kelola identitas platform, logo, gambar QRIS, rekening bank aktif, fee layanan global, harga add-on kuota, serta kontak dukungan &amp; media sosial untuk halaman legal.
        </p>
      </div>
      <PengaturanAdminClient
        settings={settings}
        logoUrl={getPublicStorageUrl(settings?.logoPath)}
        qrisUrl={getPublicStorageUrl(settings?.qrisImagePath)}
        banks={banks}
      />
    </div>
  );
}

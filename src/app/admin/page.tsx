import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { requireSuperAdmin } from "@/lib/session";
import { getAdminOverviewStats, type AdminOverviewStats } from "@/lib/db/repositories/platform";
import { hasDatabaseUrl } from "@/lib/db/pool";

export const metadata: Metadata = {
  title: "Super Admin",
};

export default async function AdminDashboardPage() {
  const ctx = await requireSuperAdmin();

  let stats: AdminOverviewStats | null = null;
  let loadError: string | null = null;

  if (hasDatabaseUrl()) {
    try {
      stats = await getAdminOverviewStats();
    } catch {
      loadError =
        "Data ringkasan belum dapat dimuat. Pastikan db/schema.sql sudah dijalankan di Supabase.";
    }
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <section className="rounded-2xl bg-gradient-hero text-white p-6 sm:p-8 shadow-glow">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
          Area Super Admin
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold">
          Halo, {ctx.user.name}
        </h1>
        <p className="mt-1.5 text-sm text-indigo-100 max-w-2xl">
          Kelola katalog paket, harga kuota add-on, verifikasi pembayaran, dan
          status tenant tanpa akses ke dokumen sekolah.
        </p>
      </section>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-warning-light border border-warning/30 text-warning-700 text-sm"
        >
          {loadError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardBody>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Total Tenant
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-900 tabular-nums">
              {stats?.totalTenants ?? 0}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Aktif: {stats?.activeTenants ?? 0} &middot; Trial:{" "}
              {stats?.trialTenants ?? 0}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Tenant Kadaluarsa / Suspend
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-900 tabular-nums">
              {(stats?.expiredTenants ?? 0) + (stats?.suspendedTenants ?? 0)}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Kadaluarsa: {stats?.expiredTenants ?? 0} &middot; Suspend:{" "}
              {stats?.suspendedTenants ?? 0}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Menunggu Verifikasi
            </p>
            <p className="mt-2 text-3xl font-bold text-primary tabular-nums">
              {stats?.pendingPayments ?? 0}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Pengajuan paket, topup, dan kuota add-on
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Akses Data Platform Terisolasi
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Seluruh metrik di atas dibaca eksklusif dari tabel platform (`schools`
              dan `payment_submissions`) tanpa menyentuh tabel `documents`.
            </p>
          </div>
          <Link
            href="/admin/paket"
            className="text-sm font-semibold text-primary hover:underline shrink-0"
          >
            Kelola Paket &rarr;
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}

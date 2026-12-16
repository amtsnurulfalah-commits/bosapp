import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { requireSuperAdmin } from "@/lib/session";
import { hasDatabaseUrl } from "@/lib/db/pool";
import {
  getAdminOverviewStats,
  getPlatformSettings,
} from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";

export const preferredRegion = "sin1";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireSuperAdmin();

  const [settings, stats] = await Promise.all([
    hasDatabaseUrl() ? getPlatformSettings().catch(() => null) : Promise.resolve(null),
    hasDatabaseUrl() ? getAdminOverviewStats().catch(() => null) : Promise.resolve(null),
  ]);

  const platformName = settings?.platformName || "BOSAPP";
  const logoUrl = settings?.logoPath ? getPublicStorageUrl(settings.logoPath) : null;

  return (
    <AppShell
      mode="admin"
      role="super_admin"
      userName={ctx.user.name}
      userEmail={ctx.user.email}
      userImage={ctx.user.image}
      expiresAtIso={ctx.expiresAtIso}
      platformName={platformName}
      logoUrl={logoUrl}
      pendingPayments={stats?.pendingPayments ?? 0}
    >
      {children}
    </AppShell>
  );
}

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import type { TenantStatusSummary } from "@/components/layout/navigation-config";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { TenantStatusModal } from "@/components/session/TenantStatusModal";
import { requireTenantSession } from "@/lib/session";
import { getDashboardSummary } from "@/lib/documents/queries";
import { hasDatabaseUrl } from "@/lib/db/pool";
import { getPlatformSettings } from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";

export const preferredRegion = "sin1";

export default async function TenantAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireTenantSession();

  const [summary, settings] = await Promise.all([
    getDashboardSummary(ctx.user.id, ctx.schoolId, ctx.timezone).catch(() => null),
    hasDatabaseUrl() ? getPlatformSettings().catch(() => null) : Promise.resolve(null),
  ]);

  const platformName = settings?.platformName || "BOSAPP";
  const logoUrl = settings?.logoPath ? getPublicStorageUrl(settings.logoPath) : null;

  const tenantStatus: TenantStatusSummary | null = ctx.tenantState
    ? {
        status: ctx.tenantState.status,
        endsAtIso: ctx.tenantState.endsAt ? ctx.tenantState.endsAt.toISOString() : null,
        isReadOnly: ctx.tenantState.isReadOnly,
      }
    : null;

  return (
    <QueryProvider>
      <AppShell
        mode="tenant"
        role={ctx.role}
        userName={ctx.user.name}
        userEmail={ctx.user.email}
        userImage={ctx.user.image}
        expiresAtIso={ctx.expiresAtIso}
        platformName={platformName}
        logoUrl={logoUrl}
        schoolName={ctx.schoolName}
        docCounts={summary?.counts}
        tenantStatus={tenantStatus}
      >
        {children}
      </AppShell>
      {ctx.tenantState?.isReadOnly && (
        <TenantStatusModal
          status={ctx.tenantState.status}
          reasonMessage={ctx.tenantState.reasonMessage}
        />
      )}
    </QueryProvider>
  );
}

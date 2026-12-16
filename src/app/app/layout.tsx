import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { TenantStatusModal } from "@/components/session/TenantStatusModal";
import { requireTenantSession } from "@/lib/session";
import { getDashboardSummary } from "@/lib/documents/queries";

export default async function TenantAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireTenantSession();
  const summary = await getDashboardSummary(
    ctx.user.id,
    ctx.schoolId,
    ctx.timezone
  ).catch(() => null);

  return (
    <QueryProvider>
      <div className="min-h-screen flex flex-col md:flex-row">
        <Sidebar
          mode="tenant"
          role={ctx.role}
          userName={ctx.user.name}
          userEmail={ctx.user.email}
          expiresAtIso={ctx.expiresAtIso}
          schoolName={ctx.schoolName}
          docCounts={summary?.counts}
        />
        <main id="app-view" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>
        {ctx.tenantState?.isReadOnly && (
          <TenantStatusModal
            status={ctx.tenantState.status}
            reasonMessage={ctx.tenantState.reasonMessage}
          />
        )}
      </div>
    </QueryProvider>
  );
}

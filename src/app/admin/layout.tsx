import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { requireSuperAdmin } from "@/lib/session";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireSuperAdmin();

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar
        mode="admin"
        role="super_admin"
        userName={ctx.user.name}
        userEmail={ctx.user.email}
        expiresAtIso={ctx.expiresAtIso}
      />
      <main id="app-view" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

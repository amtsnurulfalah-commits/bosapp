"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { NavigationProgress } from "./NavigationProgress";
import type { TenantStatusSummary } from "./navigation-config";

const SIDEBAR_STORAGE_KEY = "bosapp.sidebar.collapsed";

const ROLE_LABEL: Record<AppShellProps["role"], string> = {
  super_admin: "Super Admin",
  school_admin: "Admin Sekolah",
  school_staff: "Staf Sekolah",
};

export interface AppShellProps {
  mode: "tenant" | "admin";
  role: "super_admin" | "school_admin" | "school_staff";
  userName: string;
  userEmail: string;
  userImage?: string | null;
  expiresAtIso: string;
  platformName: string;
  logoUrl?: string | null;
  schoolName?: string;
  docCounts?: Partial<Record<string, number>>;
  pendingPayments?: number;
  tenantStatus?: TenantStatusSummary | null;
  children: React.ReactNode;
}

export function AppShell({
  mode,
  role,
  userName,
  userEmail,
  userImage,
  expiresAtIso,
  platformName,
  logoUrl,
  schoolName,
  docCounts,
  pendingPayments,
  tenantStatus,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Baca preferensi mini-rail setelah mount untuk mencegah hydration mismatch
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "1") {
        setCollapsed(true);
      }
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }, []);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan bila localStorage tidak tersedia
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen supports-[min-height:100dvh]:min-h-[100dvh] flex bg-transparent overflow-x-clip">
      <NavigationProgress />
      <Sidebar
        mode={mode}
        role={role}
        platformName={platformName}
        logoUrl={logoUrl}
        schoolName={schoolName}
        docCounts={docCounts}
        pendingPayments={pendingPayments}
        tenantStatus={tenantStatus}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen supports-[min-height:100dvh]:min-h-[100dvh]">
        <Navbar
          mode={mode}
          role={role}
          roleLabel={ROLE_LABEL[role]}
          userName={userName}
          userEmail={userEmail}
          userImage={userImage}
          expiresAtIso={expiresAtIso}
          tenantStatus={tenantStatus}
          collapsed={collapsed}
          onToggleCollapse={handleToggleCollapse}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main
          id="app-view"
          className="flex-1 w-full min-w-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8"
        >
          <div className="w-full max-w-7xl mx-auto">{children}</div>
        </main>

        <Footer
          mode={mode}
          role={role}
          platformName={platformName}
          schoolName={schoolName}
        />
      </div>
    </div>
  );
}

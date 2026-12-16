"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconChevronRight,
  IconMenu,
  IconPanelLeftClose,
  IconPanelLeftOpen,
} from "@/components/ui/Icons";
import {
  formatTenantStatusBadge,
  resolveRouteMeta,
  type TenantStatusSummary,
} from "./navigation-config";
import { UserMenuDropdown } from "./UserMenuDropdown";

export interface NavbarProps {
  mode: "tenant" | "admin";
  role: "super_admin" | "school_admin" | "school_staff";
  roleLabel: string;
  userName: string;
  userEmail: string;
  userImage?: string | null;
  expiresAtIso: string;
  tenantStatus?: TenantStatusSummary | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

export function Navbar({
  mode,
  role,
  roleLabel,
  userName,
  userEmail,
  userImage,
  expiresAtIso,
  tenantStatus,
  collapsed,
  onToggleCollapse,
  onOpenMobile,
}: NavbarProps) {
  const pathname = usePathname();
  const routeMeta = resolveRouteMeta(pathname, mode);

  const showTenantStatusPill =
    mode === "tenant" && role === "school_admin" && Boolean(tenantStatus);
  const statusBadge =
    showTenantStatusPill && tenantStatus
      ? formatTenantStatusBadge(tenantStatus)
      : null;

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-neutral-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      {/* Kiri: Toggle sidebar + Breadcrumb (desktop) / Judul halaman (mobile) */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {/* Tombol drawer mobile (< md) */}
        <button
          id="nav-toggle"
          type="button"
          onClick={onOpenMobile}
          aria-label="Buka menu navigasi"
          className="md:hidden p-2 -ml-1 rounded-xl text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
        >
          <IconMenu className="w-5 h-5" />
        </button>

        {/* Tombol collapse mini-rail desktop (md+) */}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          className="hidden md:inline-flex p-2 -ml-1 rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
        >
          {collapsed ? (
            <IconPanelLeftOpen className="w-5 h-5" />
          ) : (
            <IconPanelLeftClose className="w-5 h-5" />
          )}
        </button>

        <span
          aria-hidden="true"
          className="hidden md:block h-5 w-px bg-neutral-200/90"
        />

        {/* Judul ringkas di mobile */}
        <h1 className="md:hidden text-sm font-bold text-neutral-900 truncate">
          {routeMeta.title}
        </h1>

        {/* Breadcrumb dinamis di desktop */}
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-1.5 text-sm min-w-0"
        >
          {routeMeta.breadcrumbs.map((crumb, index) => {
            const isLast = index === routeMeta.breadcrumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.label}-${index}`}>
                {index > 0 && (
                  <IconChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                )}
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="text-neutral-500 hover:text-primary font-medium truncate transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    className={`truncate ${
                      isLast
                        ? "font-semibold text-neutral-900"
                        : "text-neutral-500 font-medium"
                    }`}
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Kanan: Status Pill (khusus school_admin, desktop) + User Menu Dropdown */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {statusBadge && (
          <Link
            href="/app/langgananku"
            title="Kelola status langganan sekolah"
            className={`hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${statusBadge.toneClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusBadge.dotClass}`} />
            <span>{statusBadge.label}</span>
          </Link>
        )}

        <UserMenuDropdown
          userName={userName}
          userEmail={userEmail}
          userImage={userImage}
          roleLabel={roleLabel}
          expiresAtIso={expiresAtIso}
          variant={mode}
        />
      </div>
    </header>
  );
}

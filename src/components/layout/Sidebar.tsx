"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DOCUMENT_TYPE_META, TYPE_ORDER } from "@/lib/documents/types";
import {
  DocumentTypeIcon,
  IconBuilding,
  IconChevronDown,
  IconClose,
  IconCreditCard,
  IconDashboard,
  IconPackage,
  IconSettings,
  IconShield,
  IconSliders,
  IconUsers,
} from "@/components/ui/Icons";
import { BrandLogoImage } from "@/components/ui/BrandLogoImage";
import {
  ADMIN_NAV_GROUPS,
  formatTenantStatusBadge,
  getBrandInitials,
  TENANT_DOCUMENT_PHASES,
  type AdminNavIconKey,
  type TenantStatusSummary,
} from "./navigation-config";

export interface SidebarProps {
  mode: "tenant" | "admin";
  role: "super_admin" | "school_admin" | "school_staff";
  platformName: string;
  logoUrl?: string | null;
  schoolName?: string;
  docCounts?: Partial<Record<string, number>>;
  pendingPayments?: number;
  tenantStatus?: TenantStatusSummary | null;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ADMIN_ICON_MAP: Record<AdminNavIconKey, React.ComponentType<{ className?: string }>> = {
  building: IconBuilding,
  "credit-card": IconCreditCard,
  shield: IconShield,
  package: IconPackage,
  sliders: IconSliders,
  settings: IconSettings,
};

export function Sidebar({
  mode,
  role,
  platformName,
  logoUrl,
  schoolName,
  docCounts = {},
  pendingPayments = 0,
  tenantStatus,
  collapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = mode === "admin";

  // Kunci scroll body dan dukung tombol Escape saat drawer seluler terbuka
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  // Tutup drawer otomatis ketika rute berpindah
  useEffect(() => {
    onCloseMobile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Default: seluruh grup menu terbuka
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { "tenant-system": true };
    for (const phase of TENANT_DOCUMENT_PHASES) {
      initial[phase.id] = true;
    }
    for (const group of ADMIN_NAV_GROUPS) {
      initial[group.id] = true;
    }
    return initial;
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !(prev[groupId] ?? true) }));
  };

  const totalDocs = TYPE_ORDER.reduce((sum, t) => sum + (docCounts[t] ?? 0), 0);

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const showMobileStatusPill =
    !isAdmin && role === "school_admin" && Boolean(tenantStatus);
  const mobileStatusBadge =
    showMobileStatusPill && tenantStatus
      ? formatTenantStatusBadge(tenantStatus)
      : null;

  const renderBrand = () => (
    <div
      className={`h-16 flex items-center border-b shrink-0 transition-all ${
        collapsed ? "md:justify-center md:px-2 px-4 justify-between" : "px-4 justify-between"
      } ${isAdmin ? "border-slate-800" : "border-neutral-200/80"}`}
    >
      <Link
        href={isAdmin ? "/admin" : "/app/dashboard"}
        title={platformName}
        className={`flex items-center gap-2.5 min-w-0 group ${
          collapsed ? "md:justify-center" : ""
        }`}
        onClick={onCloseMobile}
      >
        <div
          className={`relative w-9 h-9 rounded-xl shrink-0 flex items-center justify-center shadow-sm overflow-hidden ${
            logoUrl
              ? isAdmin
                ? "bg-slate-800 ring-1 ring-slate-700"
                : "bg-white ring-1 ring-neutral-200"
              : isAdmin
                ? "bg-gradient-to-br from-indigo-500 to-sky-500 text-white font-bold text-sm"
                : "bg-gradient-primary text-white font-bold text-sm"
          }`}
        >
          <BrandLogoImage
            src={logoUrl}
            alt={platformName}
            fallbackText={getBrandInitials(platformName)}
            fallbackClassName={
              logoUrl
                ? isAdmin
                  ? "text-white font-bold text-sm"
                  : "text-primary font-bold text-sm"
                : ""
            }
          />
        </div>
        <div className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
          <p
            className={`text-sm font-bold tracking-tight leading-none truncate ${
              isAdmin ? "text-white" : "text-neutral-900"
            }`}
          >
            {platformName}
          </p>
          <p
            className={`text-[11px] truncate max-w-[155px] mt-1 ${
              isAdmin ? "text-slate-400" : "text-neutral-500"
            }`}
          >
            {isAdmin ? "Platform Console" : schoolName || "Area Sekolah"}
          </p>
        </div>
      </Link>

      <button
        type="button"
        onClick={onCloseMobile}
        aria-label="Tutup menu navigasi"
        className={`md:hidden p-2 rounded-xl transition-colors ${
          isAdmin
            ? "text-slate-400 hover:bg-slate-800 hover:text-white"
            : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
        }`}
      >
        <IconClose className="w-5 h-5" />
      </button>
    </div>
  );

  const renderTenantNav = () => (
    <nav
      id="nav-menu"
      aria-label="Navigasi utama"
      className={`flex-1 overflow-y-auto overscroll-contain py-4 space-y-4 ${
        collapsed ? "md:px-2 px-3" : "px-3"
      }`}
    >
      {/* Status Pill khusus school_admin di dalam drawer mobile */}
      {mobileStatusBadge && (
        <div className="md:hidden pb-2 border-b border-neutral-100">
          <Link
            href="/app/langgananku"
            onClick={onCloseMobile}
            className={`w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${mobileStatusBadge.toneClass}`}
          >
            <span className="inline-flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${mobileStatusBadge.dotClass}`} />
              <span>{mobileStatusBadge.label}</span>
            </span>
            <span className="text-[11px] opacity-80">Kelola &rarr;</span>
          </Link>
        </div>
      )}

      {/* Dashboard */}
      <div>
        <Link
          href="/app/dashboard"
          title="Dashboard"
          aria-current={isActive("/app/dashboard", true) ? "page" : undefined}
          onClick={onCloseMobile}
          className={`nav-link flex items-center rounded-xl text-sm transition-colors ${
            collapsed ? "md:justify-center md:px-0 px-3 gap-3" : "px-3 gap-3"
          } py-2.5 ${
            isActive("/app/dashboard", true)
              ? "bg-primary-light text-primary-700 font-semibold"
              : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
          }`}
        >
          <span className="w-7 h-7 rounded-lg bg-indigo-600 bg-gradient-primary text-white flex items-center justify-center shrink-0 shadow-sm">
            <IconDashboard className="w-4 h-4 shrink-0" />
          </span>
          <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>Dashboard</span>
        </Link>
      </div>

      {/* Ringkasan header dokumen */}
      {!collapsed && (
        <div className="flex items-center justify-between px-3 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Dokumen SPJ
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-light text-primary-700 tabular-nums">
            {totalDocs}
          </span>
        </div>
      )}

      {/* 3 Fase Pengadaan (Collapsible) */}
      <div className="space-y-3">
        {TENANT_DOCUMENT_PHASES.map((phase) => {
          const isOpen = openGroups[phase.id] ?? true;
          const phaseCount = phase.types.reduce((sum, t) => sum + (docCounts[t] ?? 0), 0);

          return (
            <div key={phase.id}>
              {collapsed ? (
                <div
                  title={phase.label}
                  className="hidden md:block my-2 border-t border-neutral-200/80"
                />
              ) : null}

              <button
                type="button"
                onClick={() => toggleGroup(phase.id)}
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100/70 transition-colors ${
                  collapsed ? "md:hidden" : ""
                }`}
              >
                <span className="truncate text-left">{phase.label}</span>
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-neutral-100 text-neutral-500 tabular-nums">
                    {phaseCount}
                  </span>
                  <IconChevronDown
                    className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
                      isOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </span>
              </button>

              {(isOpen || collapsed) && (
                <ul className={`space-y-1 ${collapsed ? "md:mt-0 mt-1" : "mt-1"}`}>
                  {phase.types.map((docType) => {
                    const meta = DOCUMENT_TYPE_META[docType];
                    const href = `/app/dokumen/${docType}`;
                    const active = isActive(href);
                    const count = docCounts[docType] ?? 0;

                    return (
                      <li key={docType}>
                        <Link
                          href={href}
                          title={`${meta.label} (${meta.code}) · ${count} dokumen`}
                          aria-current={active ? "page" : undefined}
                          onClick={onCloseMobile}
                          className={`nav-link group flex items-center rounded-xl text-xs transition-colors ${
                            collapsed
                              ? "md:justify-center md:px-0 px-3 justify-between gap-2"
                              : "justify-between gap-2 px-3"
                          } py-2 ${
                            active
                              ? "bg-primary-light text-primary-700 font-semibold"
                              : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`relative w-6 h-6 rounded-lg bg-indigo-600 bg-gradient-to-br ${meta.accentGradient} text-white flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}
                            >
                              <DocumentTypeIcon type={docType} className="w-3.5 h-3.5 shrink-0" />
                            </span>
                            <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>
                              {meta.shortLabel}
                            </span>
                          </span>
                          <span
                            className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                              collapsed ? "md:hidden" : ""
                            } ${
                              active
                                ? "bg-white text-primary-700"
                                : "bg-neutral-100 text-neutral-500"
                            }`}
                          >
                            {count}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* Sistem & Akun (khusus school_admin, collapsible) */}
      {role === "school_admin" && (
        <div className="pt-2 border-t border-neutral-100">
          <button
            type="button"
            onClick={() => toggleGroup("tenant-system")}
            aria-expanded={openGroups["tenant-system"] ?? true}
            className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100/70 transition-colors ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            <span>Sistem &amp; Akun</span>
            <IconChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                openGroups["tenant-system"] ?? true ? "rotate-0" : "-rotate-90"
              }`}
            />
          </button>

          {((openGroups["tenant-system"] ?? true) || collapsed) && (
            <ul className={`space-y-1 ${collapsed ? "md:mt-1 mt-1" : "mt-1"}`}>
              {[
                { href: "/app/pengaturan", label: "Pengaturan", icon: IconSettings },
                { href: "/app/pengguna", label: "Pengguna", icon: IconUsers },
                { href: "/app/langgananku", label: "Langgananku", icon: IconCreditCard },
              ].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      aria-current={active ? "page" : undefined}
                      onClick={onCloseMobile}
                      className={`nav-link flex items-center rounded-xl text-xs transition-colors ${
                        collapsed
                          ? "md:justify-center md:px-0 px-3 gap-2.5"
                          : "px-3 gap-2.5"
                      } py-2 ${
                        active
                          ? "bg-primary-light text-primary-700 font-semibold"
                          : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </nav>
  );

  const renderAdminNav = () => (
    <nav
      id="nav-menu"
      aria-label="Navigasi Super Admin"
      className={`flex-1 overflow-y-auto overscroll-contain py-4 space-y-4 ${
        collapsed ? "md:px-2 px-3" : "px-3"
      }`}
    >
      {/* Dashboard Super Admin */}
      <div>
        <Link
          href="/admin"
          title="Dashboard Super Admin"
          aria-current={isActive("/admin", true) ? "page" : undefined}
          onClick={onCloseMobile}
          className={`nav-link flex items-center rounded-xl text-sm transition-colors ${
            collapsed ? "md:justify-center md:px-0 px-3 gap-3" : "px-3 gap-3"
          } py-2.5 ${
            isActive("/admin", true)
              ? "bg-indigo-500/20 text-white font-semibold"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white font-medium"
          }`}
        >
          <span className="w-7 h-7 rounded-lg bg-indigo-600 bg-gradient-to-br from-indigo-500 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <IconDashboard className="w-4 h-4 shrink-0" />
          </span>
          <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>Dashboard</span>
        </Link>
      </div>

      {/* 2 Grup Collapsible Super Admin */}
      <div className="space-y-4">
        {ADMIN_NAV_GROUPS.map((group) => {
          const isOpen = openGroups[group.id] ?? true;

          return (
            <div key={group.id}>
              {collapsed ? (
                <div
                  title={group.label}
                  className="hidden md:block my-2 border-t border-slate-800"
                />
              ) : null}

              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 transition-colors ${
                  collapsed ? "md:hidden" : ""
                }`}
              >
                <span className="truncate text-left">{group.label}</span>
                <IconChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    isOpen ? "rotate-0" : "-rotate-90"
                  }`}
                />
              </button>

              {(isOpen || collapsed) && (
                <ul className={`space-y-1 ${collapsed ? "md:mt-0 mt-1" : "mt-1"}`}>
                  {group.items.map((item) => {
                    const Icon = ADMIN_ICON_MAP[item.icon];
                    const active = isActive(item.href, item.exact ?? false);
                    const showBadge =
                      Boolean(item.showPendingBadge) && pendingPayments > 0;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          title={
                            showBadge
                              ? `${item.label} (${pendingPayments} menunggu verifikasi)`
                              : item.label
                          }
                          aria-current={active ? "page" : undefined}
                          onClick={onCloseMobile}
                          className={`nav-link relative flex items-center rounded-xl text-sm transition-colors ${
                            collapsed
                              ? "md:justify-center md:px-0 px-3 justify-between gap-2.5"
                              : "justify-between gap-2.5 px-3"
                          } py-2.5 ${
                            active
                              ? "bg-indigo-500/20 text-white font-semibold"
                              : "text-slate-300 hover:bg-slate-800/80 hover:text-white font-medium"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="relative shrink-0">
                              <Icon className="w-4 h-4" />
                              {showBadge && collapsed && (
                                <span
                                  aria-hidden="true"
                                  className="hidden md:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-900"
                                />
                              )}
                            </span>
                            <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>
                              {item.label}
                            </span>
                          </span>
                          {showBadge && (
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 tabular-nums shrink-0 ${
                                collapsed ? "md:hidden" : ""
                              }`}
                            >
                              {pendingPayments}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );

  return (
    <>
      {/* Backdrop mobile off-canvas */}
      {mobileOpen && (
        <div
          id="nav-backdrop"
          className="no-print md:hidden fixed inset-0 z-40 bg-neutral-900/50 backdrop-blur-sm animate-fade-in"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="sidebar"
        className={`no-print fixed md:sticky top-0 left-0 z-50 md:z-20 h-screen supports-[height:100dvh]:h-[100dvh] shrink-0 flex flex-col border-r transition-all duration-200 ease-out w-[min(16rem,85vw)] md:w-64 ${
          collapsed ? "md:w-[72px]" : "md:w-64"
        } ${
          isAdmin
            ? "bg-slate-900 border-slate-800 text-slate-100"
            : "bg-white/95 backdrop-blur-md border-neutral-200/80 text-neutral-800"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        {renderBrand()}
        {isAdmin ? renderAdminNav() : renderTenantNav()}
      </aside>
    </>
  );
}

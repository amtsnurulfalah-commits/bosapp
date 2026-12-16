"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DOCUMENT_TYPE_META, TYPE_ORDER } from "@/lib/documents/types";
import {
  IconBuilding,
  IconClose,
  IconCreditCard,
  IconDashboard,
  IconDocument,
  IconMenu,
  IconPackage,
  IconSettings,
  IconShield,
  IconSliders,
  IconUsers,
} from "@/components/ui/Icons";
import { ProfileCard } from "./ProfileCard";

export interface SidebarProps {
  mode: "tenant" | "admin";
  role: "super_admin" | "school_admin" | "school_staff";
  userName: string;
  userEmail: string;
  expiresAtIso: string;
  schoolName?: string;
  docCounts?: Partial<Record<string, number>>;
}

const ROLE_LABEL: Record<SidebarProps["role"], string> = {
  super_admin: "Super Admin",
  school_admin: "Admin Sekolah",
  school_staff: "Staf Sekolah",
};

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: IconDashboard, exact: true },
  { href: "/admin/paket", label: "Katalog Paket", icon: IconPackage, exact: false },
  { href: "/admin/kuota", label: "Harga Kuota", icon: IconSliders, exact: false },
  { href: "/admin/tenant", label: "Daftar Tenant", icon: IconBuilding, exact: false },
  { href: "/admin/pembayaran", label: "Verifikasi Pembayaran", icon: IconCreditCard, exact: false },
  { href: "/admin/penyesuaian", label: "Penyesuaian Manual", icon: IconShield, exact: false },
  { href: "/admin/pengaturan", label: "Pengaturan Platform", icon: IconSettings, exact: false },
];

export function Sidebar({
  mode,
  role,
  userName,
  userEmail,
  expiresAtIso,
  schoolName,
  docCounts = {},
}: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const totalDocs = TYPE_ORDER.reduce((sum, t) => sum + (docCounts[t] ?? 0), 0);

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderBrand = () => (
    <div className="flex items-center justify-between px-4 py-4 border-b border-neutral-100">
      <Link
        href={mode === "admin" ? "/admin" : "/app/dashboard"}
        className="flex items-center gap-2.5 group"
        onClick={() => setMobileOpen(false)}
      >
        <div className="relative w-9 h-9 rounded-xl bg-gradient-primary text-white font-bold text-sm flex items-center justify-center shadow-sm">
          BA
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-success ring-2 ring-white" />
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold tracking-tight text-neutral-900 leading-none">
            BOSAPP
          </p>
          <p className="text-[11px] text-neutral-500 truncate max-w-[140px] mt-0.5">
            {mode === "admin" ? "Area Super Admin" : schoolName || "Area Sekolah"}
          </p>
        </div>
      </Link>
      <button
        type="button"
        onClick={() => setMobileOpen(false)}
        aria-label="Tutup menu navigasi"
        className="md:hidden p-2 rounded-xl text-neutral-500 hover:bg-neutral-100"
      >
        <IconClose className="w-5 h-5" />
      </button>
    </div>
  );

  const renderTenantNav = () => (
    <nav id="nav-menu" aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      <div>
        <Link
          href="/app/dashboard"
          aria-current={isActive("/app/dashboard", true) ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
          className={`nav-link flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
            isActive("/app/dashboard", true)
              ? "bg-primary-light text-primary-700 font-semibold"
              : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
          }`}
        >
          <span className="w-7 h-7 rounded-lg bg-gradient-primary text-white flex items-center justify-center shrink-0 shadow-sm">
            <IconDashboard className="w-4 h-4" />
          </span>
          <span>Dashboard</span>
        </Link>
      </div>

      <div>
        <div className="flex items-center justify-between px-3 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Dokumen
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-light text-primary-700 tabular-nums">
            {totalDocs}
          </span>
        </div>
        <ul className="space-y-1">
          {TYPE_ORDER.map((docType) => {
            const meta = DOCUMENT_TYPE_META[docType];
            const href = `/app/dokumen/${docType}`;
            const active = isActive(href);
            const count = docCounts[docType] ?? 0;

            return (
              <li key={docType}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`nav-link group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors ${
                    active
                      ? "bg-primary-light text-primary-700 font-semibold"
                      : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg bg-gradient-to-br ${meta.accentGradient} text-white flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}
                    >
                      <IconDocument className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{meta.shortLabel}</span>
                  </span>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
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
      </div>

      {role === "school_admin" && (
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Sistem &amp; Akun
          </p>
          <ul className="space-y-1">
            <li>
              <Link
                href="/app/pengaturan"
                aria-current={isActive("/app/pengaturan") ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`nav-link flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-colors ${
                  isActive("/app/pengaturan")
                    ? "bg-primary-light text-primary-700 font-semibold"
                    : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
                }`}
              >
                <IconSettings className="w-4 h-4 shrink-0" />
                <span>Pengaturan</span>
              </Link>
            </li>
            <li>
              <Link
                href="/app/pengguna"
                aria-current={isActive("/app/pengguna") ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`nav-link flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-colors ${
                  isActive("/app/pengguna")
                    ? "bg-primary-light text-primary-700 font-semibold"
                    : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
                }`}
              >
                <IconUsers className="w-4 h-4 shrink-0" />
                <span>Pengguna</span>
              </Link>
            </li>
            <li>
              <Link
                href="/app/langgananku"
                aria-current={isActive("/app/langgananku") ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`nav-link flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-colors ${
                  isActive("/app/langgananku")
                    ? "bg-primary-light text-primary-700 font-semibold"
                    : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
                }`}
              >
                <IconCreditCard className="w-4 h-4 shrink-0" />
                <span>Langgananku</span>
              </Link>
            </li>
          </ul>
        </div>
      )}
    </nav>
  );

  const renderAdminNav = () => (
    <nav id="nav-menu" aria-label="Navigasi Super Admin" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
        Platform
      </p>
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={() => setMobileOpen(false)}
            className={`nav-link flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-colors ${
              active
                ? "bg-primary-light text-primary-700 font-semibold"
                : "text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900 font-medium"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Header seluler (<md) */}
      <header className="no-print md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80 px-4 h-14 flex items-center justify-between">
        <Link
          href={mode === "admin" ? "/admin" : "/app/dashboard"}
          className="flex items-center gap-2"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-primary text-white font-bold text-xs flex items-center justify-center">
            BA
          </div>
          <span className="font-bold text-neutral-900">BOSAPP</span>
        </Link>
        <button
          id="nav-toggle"
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={mobileOpen}
          className="p-2 rounded-xl text-neutral-600 hover:bg-neutral-100"
        >
          <IconMenu className="w-6 h-6" />
        </button>
      </header>

      {/* Backdrop mobile off-canvas */}
      {mobileOpen && (
        <div
          id="nav-backdrop"
          className="no-print md:hidden fixed inset-0 z-40 bg-neutral-900/50 backdrop-blur-sm animate-fade-in"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="sidebar"
        className={`no-print fixed md:sticky top-0 left-0 z-50 md:z-20 h-screen w-64 shrink-0 bg-white/95 backdrop-blur-md border-r border-neutral-200/80 flex flex-col transition-transform duration-200 ease-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {renderBrand()}
        {mode === "admin" ? renderAdminNav() : renderTenantNav()}
        <div className="p-3 border-t border-neutral-100">
          <ProfileCard
            userName={userName}
            userEmail={userEmail}
            roleLabel={ROLE_LABEL[role]}
            expiresAtIso={expiresAtIso}
          />
        </div>
      </aside>
    </>
  );
}

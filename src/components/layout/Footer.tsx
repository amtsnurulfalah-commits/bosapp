"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconExternalLink, IconShieldCheck } from "@/components/ui/Icons";
import { APP_VERSION, LEGAL_LINKS } from "./navigation-config";

export interface FooterProps {
  mode: "tenant" | "admin";
  role: "super_admin" | "school_admin" | "school_staff";
  platformName: string;
  schoolName?: string;
}

export function Footer({ mode, role, platformName, schoolName }: FooterProps) {
  const pathname = usePathname();
  const year = new Date().getFullYear();
  const encodedFrom = encodeURIComponent(pathname || (mode === "admin" ? "/admin" : "/app/dashboard"));

  return (
    <footer className="no-print mt-auto border-t border-neutral-200/80 bg-white/75 backdrop-blur-sm">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs text-neutral-500">
        {/* Sisi Kiri */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {mode === "tenant" ? (
            <>
              <span className="font-semibold text-neutral-700">
                &copy; {year} {platformName}
              </span>
              {schoolName && (
                <>
                  <span aria-hidden="true" className="text-neutral-300">
                    &middot;
                  </span>
                  <span className="text-neutral-600 font-medium truncate max-w-full sm:max-w-sm">
                    {schoolName}
                  </span>
                </>
              )}
            </>
          ) : (
            <>
              <span className="font-semibold text-neutral-800">
                {platformName} Platform Console
              </span>
              <span aria-hidden="true" className="text-neutral-300">
                &middot;
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-neutral-100 text-neutral-600 font-mono text-[11px]">
                {APP_VERSION}
              </span>
            </>
          )}
        </div>

        {/* Sisi Kanan */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {mode === "admin" && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-medium text-[11px]">
              <IconShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Isolasi Data Platform Aktif</span>
            </span>
          )}

          {mode === "tenant" && role === "school_admin" && (
            <div className="flex items-center gap-3">
              <Link
                href="/app/pengaturan"
                className="font-medium text-neutral-600 hover:text-primary transition-colors"
              >
                Pengaturan
              </Link>
              <Link
                href="/app/langgananku"
                className="font-medium text-neutral-600 hover:text-primary transition-colors"
              >
                Langgananku
              </Link>
              <span aria-hidden="true" className="hidden sm:inline text-neutral-300">
                |
              </span>
            </div>
          )}

          {/* Tombol 3 Halaman Legal (buka di tab baru + ?from=) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {LEGAL_LINKS.map((item) => (
              <a
                key={item.href}
                href={`${item.href}?from=${encodedFrom}`}
                target="_blank"
                rel="opener"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200/80 bg-neutral-50/80 text-neutral-600 hover:text-primary hover:border-primary/30 hover:bg-primary-light/50 font-medium transition-colors"
              >
                <span>{item.label}</span>
                <IconExternalLink className="w-3 h-3 opacity-60" />
              </a>
            ))}
          </div>

          {mode === "tenant" && (
            <span className="px-1.5 py-0.5 rounded-md bg-neutral-100 text-neutral-600 font-mono text-[11px]">
              {APP_VERSION}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}

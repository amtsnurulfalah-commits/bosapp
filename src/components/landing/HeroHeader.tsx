"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconClose, IconMenu } from "@/components/ui/Icons";
import type { LandingViewerRole } from "./types";

const NAV_ITEMS = [
  { href: "#dokumen", label: "10 Dokumen" },
  { href: "#alur", label: "Alur Rantai" },
  { href: "#harga", label: "Harga" },
  { href: "#fitur", label: "Fitur" },
  { href: "#faq", label: "FAQ" },
] as const;

export interface HeroHeaderProps {
  platformName: string;
  logoUrl: string | null;
  isAuthenticated: boolean;
  dashboardHref: string;
  dashboardLabel: string;
  viewerRole: LandingViewerRole;
}

export function HeroHeader({
  platformName,
  logoUrl,
  isAuthenticated,
  dashboardHref,
  dashboardLabel,
  viewerRole,
}: HeroHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        toggleBtnRef.current?.focus();
      });
    }
  }, []);

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };

    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    mediaQuery.addEventListener("change", handleMediaChange);

    // Fokus ke panel drawer saat dibuka untuk aksesibilitas keyboard
    drawerRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      mediaQuery.removeEventListener("change", handleMediaChange);
    };
  }, [menuOpen, closeMenu]);

  const showLogoImage = Boolean(logoUrl && !logoFailed);
  const isDisabledAccount = viewerRole === "disabled";

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 shrink focus-visible:rounded-xl"
          >
            {showLogoImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl!}
                alt={platformName}
                onError={() => setLogoFailed(true)}
                className="w-9 h-9 rounded-xl object-contain border border-neutral-200 bg-white p-1 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-primary text-white font-bold text-sm flex items-center justify-center shadow-sm shrink-0">
                BA
              </div>
            )}
            <span className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 truncate">
              {platformName}
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-primary transition-colors py-1"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <Link
                href={dashboardHref}
                className={`inline-flex items-center justify-center px-3.5 sm:px-4 min-h-[40px] sm:min-h-0 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors ${
                  isDisabledAccount
                    ? "bg-warning-light text-warning-700 border border-warning/30 hover:bg-amber-100"
                    : "btn-primary-grad text-white"
                }`}
              >
                {dashboardLabel}
              </Link>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="btn-primary-grad inline-flex items-center justify-center px-3.5 sm:px-4 min-h-[40px] sm:min-h-0 py-2 text-xs sm:text-sm font-semibold text-white rounded-xl"
                >
                  Daftar
                </Link>
              </>
            )}

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="landing-mobile-nav"
              aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 transition-colors"
            >
              {menuOpen ? (
                <IconClose className="w-5 h-5" />
              ) : (
                <IconMenu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="md:hidden fixed inset-0 top-16 z-40 bg-neutral-900/45 backdrop-blur-sm animate-fade-in"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeMenu(true);
            }
          }}
        >
          <div
            ref={drawerRef}
            id="landing-mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi beranda"
            tabIndex={-1}
            className="bg-white border-b border-neutral-200 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-4 space-y-4 outline-none animate-slide-up"
          >
            <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => closeMenu(false)}
                  className="flex items-center justify-between px-3.5 min-h-[44px] rounded-xl text-sm font-medium text-neutral-700 hover:bg-primary-50 hover:text-primary transition-colors"
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="text-neutral-300">
                    &rarr;
                  </span>
                </a>
              ))}
            </nav>

            <div className="pt-3 border-t border-neutral-100 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  href={dashboardHref}
                  onClick={() => closeMenu(false)}
                  className={`w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isDisabledAccount
                      ? "bg-warning-light text-warning-700 border border-warning/30"
                      : "btn-primary-grad text-white"
                  }`}
                >
                  {dashboardLabel}
                </Link>
              ) : (
                <>
                  <Link
                    href="/daftar"
                    onClick={() => closeMenu(false)}
                    className="btn-primary-grad w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                  >
                    Daftar Gratis
                  </Link>
                  <Link
                    href="/masuk"
                    onClick={() => closeMenu(false)}
                    className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-neutral-700 bg-neutral-50 border border-neutral-200 hover:bg-neutral-100 transition-colors"
                  >
                    Masuk dengan Google
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

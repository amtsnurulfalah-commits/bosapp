import Link from "next/link";
import type { LandingViewerRole } from "./types";

export interface CtaSectionsProps {
  platformName: string;
  isAuthenticated: boolean;
  dashboardHref: string;
  dashboardLabel?: string;
  viewerRole?: LandingViewerRole;
}

export function CtaSections({
  platformName,
  isAuthenticated,
  dashboardHref,
  dashboardLabel = "Buka Aplikasi",
  viewerRole = isAuthenticated ? "school_admin" : "guest",
}: CtaSectionsProps) {
  const ctaPrimaryLabel = (() => {
    if (!isAuthenticated) return "Daftar Gratis Sekarang";
    switch (viewerRole) {
      case "super_admin":
        return "Buka Panel Super Admin";
      case "unassigned":
        return "Lanjutkan Pendaftaran";
      case "invited":
        return "Terima Undangan Sekolah";
      case "disabled":
        return "Lihat Status Akun";
      default:
        return "Buka Dashboard";
    }
  })();

  return (
    <>
      <section className="py-14 sm:py-16 px-4">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-hero text-white p-7 sm:p-12 text-center shadow-glow space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Siap Merapikan Administrasi SPJ BOS Sekolah Anda?
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto leading-relaxed">
            Daftar sekarang dengan akun Google dan rasakan kemudahan menyusun 10
            dokumen SPJ pengadaan BOS dalam satu rantai terpadu.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href={isAuthenticated ? dashboardHref : "/daftar"}
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded-xl bg-white text-primary-800 font-bold text-sm hover:bg-indigo-50 transition-colors"
            >
              {ctaPrimaryLabel}
            </Link>
            {!isAuthenticated && (
              <Link
                href="/masuk"
                className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded-xl border border-white/30 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
              >
                Masuk dengan Google
              </Link>
            )}
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-neutral-200/80 bg-white/80 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p className="font-semibold text-neutral-700">
            {platformName} &copy; {new Date().getFullYear()}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link
              href="/syarat-ketentuan?from=/"
              className="py-1 hover:text-primary transition-colors"
            >
              Syarat &amp; Ketentuan
            </Link>
            <Link
              href="/kebijakan-privasi?from=/"
              className="py-1 hover:text-primary transition-colors"
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/keamanan-data?from=/"
              className="py-1 hover:text-primary transition-colors"
            >
              Keamanan Data
            </Link>
            <span aria-hidden="true" className="hidden sm:inline text-neutral-300">
              |
            </span>
            {isAuthenticated ? (
              <Link
                href={dashboardHref}
                className="py-1 font-medium text-primary hover:underline transition-colors"
              >
                {dashboardLabel}
              </Link>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="py-1 font-medium hover:text-primary transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="py-1 font-medium hover:text-primary transition-colors"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </>
  );
}

import Link from "next/link";
import { HeroHeader } from "./HeroHeader";
import type { LandingViewerRole } from "./types";

export interface HeroProps {
  platformName: string;
  logoUrl: string | null;
  isAuthenticated: boolean;
  dashboardHref: string;
  dashboardLabel?: string;
  viewerRole?: LandingViewerRole;
  trialDays?: number;
}

export function Hero({
  platformName,
  logoUrl,
  isAuthenticated,
  dashboardHref,
  dashboardLabel = "Buka Aplikasi",
  viewerRole = isAuthenticated ? "school_admin" : "guest",
  trialDays = 7,
}: HeroProps) {
  const heroPrimaryLabel = (() => {
    if (!isAuthenticated) return `Coba Gratis ${trialDays} Hari`;
    switch (viewerRole) {
      case "super_admin":
        return "Masuk ke Panel Super Admin";
      case "unassigned":
        return "Lanjutkan Pendaftaran Sekolah";
      case "invited":
        return "Terima Undangan & Masuk";
      case "disabled":
        return "Lihat Status Akun";
      default:
        return "Masuk ke Dashboard";
    }
  })();

  return (
    <>
      <HeroHeader
        platformName={platformName}
        logoUrl={logoUrl}
        isAuthenticated={isAuthenticated}
        dashboardHref={dashboardHref}
        dashboardLabel={dashboardLabel}
        viewerRole={viewerRole}
      />

      <section className="relative overflow-hidden py-14 sm:py-24 px-4">
        <div className="max-w-5xl mx-auto text-center space-y-6 sm:space-y-7 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light text-primary-700 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
            <span>SaaS Administrasi SPJ Dana BOS untuk Sekolah &amp; Madrasah</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-neutral-900 leading-tight">
            Susun 10 Dokumen SPJ Pengadaan BOS{" "}
            <span className="bg-gradient-primary bg-clip-text text-transparent">
              Cepat, Rapi, dan Tersinkron
            </span>
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto leading-relaxed">
            Dari Surat Pesanan hingga Kuitansi dan Surat Tanda Terima — lengkap
            dengan penomoran otomatis anti-duplikat, autofill lintas dokumen,
            pratinjau cetak F4/Folio, Cetak Paket satu rantai, dan kirim PDF ke email.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href={isAuthenticated ? dashboardHref : "/daftar"}
              className="btn-primary-grad w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-7 py-3.5 text-sm font-semibold text-white rounded-xl"
            >
              {heroPrimaryLabel}
            </Link>
            <a
              href="#harga"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-7 py-3.5 text-sm font-semibold text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-50 hover:border-neutral-300 rounded-xl shadow-sm transition-colors"
            >
              Lihat Paket &amp; Harga
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

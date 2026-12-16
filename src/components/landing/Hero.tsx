import React from "react";
import Link from "next/link";

export interface HeroProps {
  platformName: string;
  logoUrl: string | null;
  isAuthenticated: boolean;
  dashboardHref: string;
}

export function Hero({
  platformName,
  logoUrl,
  isAuthenticated,
  dashboardHref,
}: HeroProps) {
  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-neutral-200/80 bg-white/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={platformName}
                className="w-9 h-9 rounded-xl object-contain border border-neutral-200 bg-white p-1"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-primary text-white font-bold text-sm flex items-center justify-center shadow-sm">
                BA
              </div>
            )}
            <span className="text-lg font-bold tracking-tight text-neutral-900">
              {platformName}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600">
            <a href="#dokumen" className="hover:text-primary transition-colors">
              10 Dokumen
            </a>
            <a href="#alur" className="hover:text-primary transition-colors">
              Alur Rantai
            </a>
            <a href="#harga" className="hover:text-primary transition-colors">
              Harga
            </a>
            <a href="#fitur" className="hover:text-primary transition-colors">
              Fitur
            </a>
            <a href="#faq" className="hover:text-primary transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Link
                href={dashboardHref}
                className="btn-primary-grad px-4 py-2 text-sm font-semibold text-white rounded-xl"
              >
                Buka Aplikasi
              </Link>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="px-4 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="btn-primary-grad px-4 py-2 text-sm font-semibold text-white rounded-xl"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden py-16 sm:py-24 px-4">
        <div className="max-w-5xl mx-auto text-center space-y-7 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light text-primary-700 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-primary" />
            SaaS Administrasi SPJ Dana BOS untuk Sekolah &amp; Madrasah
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
              className="btn-primary-grad w-full sm:w-auto px-7 py-3.5 text-sm font-semibold text-white rounded-xl"
            >
              {isAuthenticated ? "Masuk ke Dashboard" : "Coba Gratis 7 Hari"}
            </Link>
            <a
              href="#harga"
              className="w-full sm:w-auto px-7 py-3.5 text-sm font-semibold text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl shadow-sm transition-colors"
            >
              Lihat Paket &amp; Harga
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

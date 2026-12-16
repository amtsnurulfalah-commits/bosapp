import React from "react";
import Link from "next/link";

export function CtaSections({
  platformName,
  isAuthenticated,
  dashboardHref,
}: {
  platformName: string;
  isAuthenticated: boolean;
  dashboardHref: string;
}) {
  return (
    <>
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-hero text-white p-8 sm:p-12 text-center shadow-glow space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Siap Merapikan Administrasi SPJ BOS Sekolah Anda?
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
            Daftar sekarang dengan akun Google dan rasakan kemudahan menyusun 10
            dokumen SPJ pengadaan BOS dalam satu rantai terpadu.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href={isAuthenticated ? dashboardHref : "/daftar"}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-white text-primary-800 font-bold text-sm hover:bg-indigo-50 transition-colors"
            >
              {isAuthenticated ? "Buka Dashboard" : "Daftar Gratis Sekarang"}
            </Link>
            {!isAuthenticated && (
              <Link
                href="/masuk"
                className="w-full sm:w-auto px-7 py-3 rounded-xl border border-white/30 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
              >
                Masuk dengan Google
              </Link>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-200/80 bg-white/80 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p className="font-semibold text-neutral-700">
            {platformName} &copy; {new Date().getFullYear()}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link
              href="/syarat-ketentuan?from=/"
              className="hover:text-primary transition-colors"
            >
              Syarat &amp; Ketentuan
            </Link>
            <Link
              href="/kebijakan-privasi?from=/"
              className="hover:text-primary transition-colors"
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/keamanan-data?from=/"
              className="hover:text-primary transition-colors"
            >
              Keamanan Data
            </Link>
            <span aria-hidden="true" className="hidden sm:inline text-neutral-300">
              |
            </span>
            <Link href="/masuk" className="font-medium hover:text-primary transition-colors">
              Masuk
            </Link>
            <Link href="/daftar" className="font-medium hover:text-primary transition-colors">
              Daftar
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}

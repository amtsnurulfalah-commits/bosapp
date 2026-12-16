import Link from "next/link";
import type { Metadata } from "next";
import { IconAlertTriangle, IconCheckCircle, IconShield } from "@/components/ui/Icons";
import { GoogleSignInButton } from "./GoogleSignInButton";

export const metadata: Metadata = {
  title: "Masuk",
};

const REASON_MESSAGES: Record<string, string> = {
  expired: "Sesi Anda telah berakhir, silakan masuk kembali.",
  auth: "Silakan masuk terlebih dahulu untuk mengakses halaman tersebut.",
  disabled: "Akun Anda dinonaktifkan oleh admin sekolah.",
  tenant_inactive:
    "Masa langganan sekolah Anda sedang tidak aktif. Hubungi admin sekolah Anda.",
};

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  const params = await searchParams;
  const alertMessage = params.reason ? REASON_MESSAGES[params.reason] : undefined;
  const safeNext =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/app/dashboard";

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-primary-900 via-primary-800 to-neutral-900">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-scale-in">
        {/* Panel Hero Edukatif (kiri) */}
        <div className="bg-gradient-hero text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center font-bold text-sm">
                BA
              </div>
              <span className="text-xl font-bold tracking-tight">BOSAPP</span>
            </Link>

            <h1 className="mt-8 text-2xl sm:text-3xl font-bold leading-snug">
              Administrasi SPJ Dana BOS yang Rapi &amp; Tersinkron
            </h1>
            <p className="mt-3 text-sm text-indigo-100 leading-relaxed">
              Satu tempat untuk menyusun 10 tipe dokumen pengadaan BOS dari Surat
              Pesanan hingga Surat Tanda Terima dengan format cetak F4/Folio.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-indigo-50">
              <li className="flex items-start gap-2.5">
                <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
                <span>Penomoran otomatis anti-duplikat &amp; rantai autofill terpadu</span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
                <span>Isolasi data per sekolah/madrasah dengan akses peran jelas</span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
                <span>Cetak Paket satu rantai pengadaan &amp; kirim PDF ke email</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center gap-2.5 text-xs text-indigo-100">
            <IconShield className="w-4 h-4 shrink-0 text-sky-300" />
            <span>
              Demi keamanan, sesi aktif berlaku tepat <strong>2 jam</strong> sejak
              masuk.
            </span>
          </div>
        </div>

        {/* Panel Masuk Google (kanan) */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-neutral-900">Masuk ke BOSAPP</h2>
            <p className="mt-1.5 text-sm text-neutral-500">
              Gunakan akun Google Anda untuk masuk. Tidak diperlukan kata sandi
              tambahan.
            </p>
          </div>

          {alertMessage && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-xl bg-warning-light border border-warning/30 text-warning-700 flex items-start gap-2.5 text-sm"
            >
              <IconAlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{alertMessage}</span>
            </div>
          )}

          <GoogleSignInButton callbackURL={safeNext} />

          <div className="mt-6 pt-6 border-t border-neutral-100 text-center text-xs text-neutral-500 space-y-2">
            <p>
              Sekolah atau madrasah Anda belum terdaftar?{" "}
              <Link
                href="/daftar"
                className="font-semibold text-primary hover:underline"
              >
                Daftarkan sekolah baru
              </Link>
            </p>
            <p>
              <Link href="/" className="text-neutral-400 hover:text-neutral-600">
                &larr; Kembali ke beranda
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

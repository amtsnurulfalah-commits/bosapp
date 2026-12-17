"use client";

import Link from "next/link";
import { useToast } from "@/components/ui/toast-host";
import { formatRupiah } from "@/lib/format/idr";
import type { PlanRecord } from "@/lib/db/repositories/platform";
import type { LandingViewerRole } from "./types";

export interface PricingProps {
  plans: PlanRecord[];
  hasTenantOrUsedTrial: boolean;
  viewerRole?: LandingViewerRole;
  trialDays?: number;
}

function getGridClass(count: number): string {
  if (count <= 1) return "grid-cols-1 max-w-md mx-auto";
  if (count === 2) return "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto";
  if (count === 4) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
  return "grid-cols-1 md:grid-cols-3";
}

export function Pricing({
  plans,
  hasTenantOrUsedTrial,
  viewerRole,
  trialDays = 7,
}: PricingProps) {
  const { showToast } = useToast();

  const effectiveRole: LandingViewerRole =
    viewerRole ?? (hasTenantOrUsedTrial ? "school_admin" : "guest");

  return (
    <section
      id="harga"
      className="scroll-mt-20 py-14 sm:py-16 px-4 bg-white/75 border-y border-neutral-200/70"
    >
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Pilihan Paket Transparan
          </h2>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            Mulai dengan coba gratis {trialDays} hari tanpa kartu kredit, lalu
            pilih paket yang sesuai kebutuhan sekolah atau madrasah Anda.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="max-w-lg mx-auto rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-neutral-800">
              Daftar paket sedang disiapkan
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Belum ada paket yang ditayangkan saat ini. Silakan muat ulang
              halaman beberapa saat lagi atau masuk untuk melihat status akun Anda.
            </p>
          </div>
        ) : (
          <div className={`grid gap-6 ${getGridClass(plans.length)}`}>
            {plans.map((plan) => {
              const isHighlighted =
                !plan.isTrial &&
                plan.durationUnit === "month" &&
                plan.durationValue >= 12;
              const durationText = `${plan.durationValue} ${
                plan.durationUnit === "day" ? "hari" : "bulan"
              }`;
              const safePrice =
                Number.isFinite(plan.priceIdr) && plan.priceIdr > 0
                  ? plan.priceIdr
                  : 0;

              const renderCta = () => {
                if (plan.isTrial) {
                  if (effectiveRole === "super_admin") {
                    return (
                      <Link
                        href="/admin/paket"
                        className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold border border-neutral-300 text-neutral-700 bg-neutral-50 hover:bg-neutral-100 transition-colors"
                      >
                        Kelola di Katalog Paket
                      </Link>
                    );
                  }

                  if (effectiveRole === "school_admin") {
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            "Masa coba gratis hanya tersedia sekali seumur akun sekolah. Buka menu Langgananku untuk memilih paket berbayar.",
                            "info"
                          )
                        }
                        className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold border border-neutral-300 text-neutral-600 bg-neutral-50 hover:bg-neutral-100 transition-colors"
                      >
                        Coba Gratis (Sudah Terpakai)
                      </button>
                    );
                  }

                  if (effectiveRole === "school_staff") {
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            "Akun Anda terdaftar sebagai Staf Sekolah. Pengelolaan paket dan langganan hanya dapat dilakukan oleh Admin Sekolah.",
                            "info"
                          )
                        }
                        className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold border border-neutral-300 text-neutral-600 bg-neutral-50 hover:bg-neutral-100 transition-colors"
                      >
                        Dikelola Admin Sekolah
                      </button>
                    );
                  }

                  if (effectiveRole === "disabled") {
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            "Akun Anda sedang dinonaktifkan oleh Admin Sekolah. Hubungi Admin Sekolah untuk mengaktifkan kembali.",
                            "error"
                          )
                        }
                        className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold border border-warning/40 text-warning-700 bg-warning-light hover:bg-amber-100 transition-colors"
                      >
                        Akun Dinonaktifkan
                      </button>
                    );
                  }

                  if (effectiveRole === "invited") {
                    return (
                      <Link
                        href="/app/dashboard"
                        className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold border border-primary text-primary bg-primary-light hover:bg-primary-100 transition-colors"
                      >
                        Terima Undangan Sekolah
                      </Link>
                    );
                  }

                  return (
                    <Link
                      href="/daftar"
                      className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold border border-primary text-primary bg-primary-light hover:bg-primary-100 transition-colors"
                    >
                      Coba Gratis
                    </Link>
                  );
                }

                // Paket Berbayar
                const paidStyle = isHighlighted
                  ? "bg-white text-primary-800 hover:bg-indigo-50 shadow-sm"
                  : "btn-primary-grad text-white";

                if (effectiveRole === "super_admin") {
                  return (
                    <Link
                      href="/admin/paket"
                      className={`w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${paidStyle}`}
                    >
                      Kelola di Katalog Paket
                    </Link>
                  );
                }

                if (effectiveRole === "school_admin") {
                  return (
                    <Link
                      href="/app/langgananku"
                      className={`w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${paidStyle}`}
                    >
                      Pilih di Langgananku
                    </Link>
                  );
                }

                if (effectiveRole === "school_staff") {
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          "Hanya Admin Sekolah yang dapat memilih atau memperpanjang paket melalui menu Langgananku.",
                          "info"
                        )
                      }
                      className={`w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
                        isHighlighted
                          ? "bg-white/15 text-white border border-white/30 hover:bg-white/25"
                          : "border border-neutral-300 text-neutral-600 bg-neutral-50 hover:bg-neutral-100"
                      }`}
                    >
                      Hubungi Admin Sekolah
                    </button>
                  );
                }

                if (effectiveRole === "disabled") {
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          "Akun Anda sedang dinonaktifkan oleh Admin Sekolah.",
                          "error"
                        )
                      }
                      className={`w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
                        isHighlighted
                          ? "bg-white/15 text-white border border-white/30 hover:bg-white/25"
                          : "border border-warning/40 text-warning-700 bg-warning-light hover:bg-amber-100"
                      }`}
                    >
                      Akun Dinonaktifkan
                    </button>
                  );
                }

                if (effectiveRole === "invited") {
                  return (
                    <Link
                      href="/app/dashboard"
                      className={`w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${paidStyle}`}
                    >
                      Terima Undangan Sekolah
                    </Link>
                  );
                }

                return (
                  <Link
                    href="/daftar"
                    className={`w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${paidStyle}`}
                  >
                    Daftar &amp; Berlangganan
                  </Link>
                );
              };

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between gap-6 border ${
                    isHighlighted
                      ? "bg-gradient-hero text-white border-transparent shadow-glow"
                      : "bg-white border-neutral-200/90 shadow-card"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-lg font-bold break-words">
                        {plan.name}
                      </h3>
                      {plan.isTrial && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-info-light text-info-700 shrink-0">
                          Sekali Seumur Akun
                        </span>
                      )}
                      {!plan.isTrial && plan.renewalDiscountPercent > 0 && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                            isHighlighted
                              ? "bg-white/20 text-white"
                              : "bg-success-light text-success-700"
                          }`}
                        >
                          Diskon perpanjang {plan.renewalDiscountPercent}%
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-3xl font-extrabold tabular-nums">
                        {safePrice === 0
                          ? "Rp0"
                          : formatRupiah(safePrice, { withSpace: true })}
                      </p>
                      <p
                        className={`text-xs mt-0.5 ${
                          isHighlighted ? "text-indigo-100" : "text-neutral-500"
                        }`}
                      >
                        Masa aktif {durationText}
                      </p>
                    </div>

                    <ul
                      className={`space-y-2 text-xs leading-relaxed ${
                        isHighlighted ? "text-indigo-50" : "text-neutral-600"
                      }`}
                    >
                      <li>&#10003; Kelola seluruh 10 tipe dokumen SPJ BOS</li>
                      <li>&#10003; Maksimal {plan.accountLimit} akun pengguna</li>
                      {plan.isTrial ? (
                        <>
                          <li>
                            &#10003; Batas cetak dokumen tunggal:{" "}
                            <strong>{plan.trialPrintLimit ?? 3} kali</strong>{" "}
                            selama trial
                          </li>
                          <li className="opacity-75">
                            &times; Cetak Paket tidak tersedia selama trial
                          </li>
                          <li className="opacity-75">
                            &times; Kirim dokumen via email tidak tersedia selama
                            trial
                          </li>
                        </>
                      ) : (
                        <>
                          <li>&#10003; Cetak dokumen tunggal tanpa batas</li>
                          <li>
                            {plan.featurePackagePrint ? "✓" : "×"} Cetak Paket
                            satu rantai
                          </li>
                          <li>
                            {plan.featureEmailSend
                              ? `✓ Kirim email: ${plan.emailQuotaSingle ?? "Tanpa batas"} tunggal / ${plan.emailQuotaPackage ?? "Tanpa batas"} paket`
                              : "× Kirim dokumen via email"}
                          </li>
                        </>
                      )}
                    </ul>
                  </div>

                  {renderCta()}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

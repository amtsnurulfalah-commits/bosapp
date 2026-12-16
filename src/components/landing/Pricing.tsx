"use client";

import React from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/toast-host";
import { formatRupiah } from "@/lib/format/idr";
import type { PlanRecord } from "@/lib/db/repositories/platform";

export interface PricingProps {
  plans: PlanRecord[];
  hasTenantOrUsedTrial: boolean;
}

export function Pricing({ plans, hasTenantOrUsedTrial }: PricingProps) {
  const { showToast } = useToast();

  return (
    <section id="harga" className="py-16 px-4 bg-white/75 border-y border-neutral-200/70">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Pilihan Paket Transparan
          </h2>
          <p className="mt-2 text-sm text-neutral-600">
            Mulai dengan coba gratis 7 hari tanpa kartu kredit, lalu pilih paket yang sesuai kebutuhan sekolah atau madrasah Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isHighlighted = !plan.isTrial && plan.durationValue >= 12;
            const durationText = `${plan.durationValue} ${
              plan.durationUnit === "day" ? "hari" : "bulan"
            }`;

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
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {plan.isTrial && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-info-light text-info-700">
                        Sekali Seumur Akun
                      </span>
                    )}
                    {!plan.isTrial && plan.renewalDiscountPercent > 0 && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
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
                      {plan.priceIdr === 0
                        ? "Rp0"
                        : formatRupiah(plan.priceIdr, { withSpace: true })}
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
                          <strong>{plan.trialPrintLimit ?? 3} kali</strong> selama trial
                        </li>
                        <li className="opacity-75">
                          &times; Cetak Paket tidak tersedia selama trial
                        </li>
                        <li className="opacity-75">
                          &times; Kirim dokumen via email tidak tersedia selama trial
                        </li>
                      </>
                    ) : (
                      <>
                        <li>&#10003; Cetak dokumen tunggal tanpa batas</li>
                        <li>
                          {plan.featurePackagePrint ? "✓" : "×"} Cetak Paket satu rantai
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

                {plan.isTrial ? (
                  hasTenantOrUsedTrial ? (
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          "Masa coba gratis hanya tersedia sekali seumur akun sekolah. Buka menu Langgananku untuk memilih paket berbayar.",
                          "info"
                        )
                      }
                      className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold border border-neutral-300 text-neutral-600 bg-neutral-50 hover:bg-neutral-100 transition-colors"
                    >
                      Coba Gratis (Sudah Terpakai)
                    </button>
                  ) : (
                    <Link
                      href="/daftar"
                      className="w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold border border-primary text-primary bg-primary-light hover:bg-primary-100 transition-colors"
                    >
                      Coba Gratis
                    </Link>
                  )
                ) : (
                  <Link
                    href={hasTenantOrUsedTrial ? "/app/langgananku" : "/daftar"}
                    className={`w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
                      isHighlighted
                        ? "bg-white text-primary-800 hover:bg-indigo-50 shadow-sm"
                        : "btn-primary-grad text-white"
                    }`}
                  >
                    {hasTenantOrUsedTrial ? "Pilih di Langgananku" : "Daftar & Berlangganan"}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

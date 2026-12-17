import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { DocumentTypeIcon } from "@/components/ui/Icons";
import { requireTenantSession } from "@/lib/session";
import { getDashboardSummary } from "@/lib/documents/queries";
import { DOCUMENT_TYPE_META, TYPE_ORDER } from "@/lib/documents/types";
import { formatDateID, getTenantYear } from "@/lib/format/date";
import type { EffectiveTenantStatus } from "@/lib/tenant-state";

export const metadata: Metadata = {
  title: "Dashboard",
};

const STATUS_BADGE: Record<
  EffectiveTenantStatus,
  { label: string; className: string }
> = {
  active: {
    label: "Langganan Aktif",
    className: "bg-success-light text-success-700",
  },
  trial: {
    label: "Masa Coba Gratis",
    className: "bg-info-light text-info-700",
  },
  expired: {
    label: "Kadaluarsa (Hanya-Baca)",
    className: "bg-warning-light text-warning-700",
  },
  suspended: {
    label: "Ditangguhkan (Hanya-Baca)",
    className: "bg-error-light text-error-700",
  },
};

export default async function TenantDashboardPage() {
  const ctx = await requireTenantSession();
  const summary = await getDashboardSummary(ctx.user.id, ctx.schoolId, ctx.timezone).catch(
    () => null
  );
  const fiscalYear = summary?.year ?? getTenantYear(new Date(), ctx.timezone);
  const state = ctx.tenantState;
  const badge = state ? STATUS_BADGE[state.status] : null;
  const isReadOnly = Boolean(state?.isReadOnly);

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-hero text-white p-6 sm:p-8 shadow-glow relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10"
        />
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold">
              Tahun Anggaran {fiscalYear}
            </span>
            {badge && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/90 text-xs font-semibold text-neutral-900">
                {badge.label}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Selamat Datang, {ctx.user.name}
          </h1>
          <p className="text-sm text-indigo-100 max-w-2xl">
            {ctx.schoolName} &middot; Ringkasan seluruh 10 tipe dokumen SPJ dana
            BOS untuk tahun anggaran {fiscalYear}.
          </p>
        </div>
      </section>

      {/* Kartu Status Langganan */}
      {state && (
        <Card>
          <CardBody className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-neutral-900">
                  Status Langganan Sekolah
                </h2>
                {badge && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-600">
                {state.endsAt
                  ? `Berlaku hingga ${formatDateID(state.endsAt, ctx.timezone)}.`
                  : "Belum ada periode aktif."}
                {state.status === "trial" &&
                  ` Sisa kuota cetak trial: ${Math.max(
                    0,
                    state.trialPrintLimit - state.trialPrintCount
                  )} dari ${state.trialPrintLimit} kali.`}
              </p>
              {state.reasonMessage && (
                <p className="text-xs font-medium text-warning-700">
                  {state.reasonMessage}
                </p>
              )}
            </div>
            {ctx.role === "school_admin" && (
              <Link
                href="/app/langgananku"
                className="btn-primary-grad px-4 py-2 text-xs font-semibold text-white rounded-xl shrink-0 text-center"
              >
                Buka Langgananku
              </Link>
            )}
          </CardBody>
        </Card>
      )}

      {/* Ringkasan Dokumen */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-neutral-900">
          Ringkasan Dokumen ({fiscalYear})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TYPE_ORDER.map((docType) => {
            const meta = DOCUMENT_TYPE_META[docType];
            const count = summary?.counts[docType] ?? 0;
            return (
              <Link key={docType} href={`/app/dokumen/${docType}`} className="block">
                <Card interactive className="h-full p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl bg-indigo-600 bg-gradient-to-br ${meta.accentGradient} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <DocumentTypeIcon type={docType} className="w-5 h-5" />
                    </div>
                    <span className="text-2xl font-extrabold text-neutral-900 tabular-nums">
                      {count}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 line-clamp-1">
                      {meta.label}
                    </p>
                    <p className="text-xs text-primary font-medium mt-1">
                      Lihat daftar &rarr;
                    </p>
                  </div>
                </Card>
              </Link>
            );
          })}

          {/* Kartu Total Dokumen */}
          <div className="rounded-2xl bg-gradient-primary text-white p-5 shadow-glow flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-white/15 text-xs font-semibold">
                Total
              </span>
              <span className="text-3xl font-extrabold tabular-nums">
                {summary?.total ?? 0}
              </span>
            </div>
            <div>
              <p className="text-sm font-bold">Total Dokumen</p>
              <p className="text-xs text-indigo-100 mt-0.5">
                Seluruh 10 jenis SPJ tahun {fiscalYear}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Aksi Cepat */}
      {!isReadOnly && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-neutral-900">Aksi Cepat</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TYPE_ORDER.map((docType) => {
              const meta = DOCUMENT_TYPE_META[docType];
              return (
                <Link
                  key={docType}
                  href={`/app/dokumen/${docType}/baru`}
                  className="group bg-white/95 border border-neutral-200/80 rounded-xl p-3.5 shadow-sm card-interactive flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Buat baru
                    </p>
                    <p className="text-xs font-semibold text-neutral-800 truncate mt-0.5">
                      {meta.label}
                    </p>
                  </div>
                  <span className="w-7 h-7 rounded-lg bg-primary-light text-primary font-bold text-sm flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5">
                    +
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

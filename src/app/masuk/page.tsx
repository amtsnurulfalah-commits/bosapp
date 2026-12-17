import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { BrandLogoImage } from "@/components/ui/BrandLogoImage";
import {
  getBrandInitials,
  LEGAL_LINKS,
} from "@/components/layout/navigation-config";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCheckCircle,
  IconInfo,
  IconShield,
  IconShieldCheck,
} from "@/components/ui/Icons";
import { hasDatabaseUrl } from "@/lib/db/pool";
import { platformQuery } from "@/lib/db/platform";
import { getPlatformSettings } from "@/lib/db/repositories/platform";
import {
  checkIsSuperAdmin,
  getServerSession,
  type AuthenticatedUser,
} from "@/lib/session";
import { getPublicStorageUrl } from "@/lib/storage";
import { computeTenantState } from "@/lib/tenant-state";
import {
  resolveMasukAlert,
  resolveRoleRedirectTarget,
  sanitizeNextPath,
  type MasukAlertTone,
  type MasukBlockedReason,
} from "./auth-params";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { SwitchAccountButton } from "./SwitchAccountButton";

export const metadata: Metadata = {
  title: "Masuk",
};

interface BlockedSessionInfo {
  reason: MasukBlockedReason;
  user: AuthenticatedUser;
}

const ALERT_TONE_CLASSES: Record<
  MasukAlertTone,
  { box: string; iconWrap: string; title: string }
> = {
  error: {
    box: "bg-error-light/85 border-error/30 text-error-700",
    iconWrap: "bg-error/15 text-error",
    title: "text-error-700",
  },
  warning: {
    box: "bg-warning-light/90 border-warning/35 text-warning-700",
    iconWrap: "bg-warning/15 text-warning-700",
    title: "text-warning-700",
  },
  info: {
    box: "bg-info-light/85 border-info/30 text-info-700",
    iconWrap: "bg-info/15 text-info-700",
    title: "text-info-700",
  },
};

/**
 * Resolusi status sesi aktif pada `/masuk` secara READ-ONLY:
 * - Pengguna aktif langsung diarahkan ke rute sesuai perannya (`super_admin` -> `/admin`,
 *   `school_admin`/`school_staff` aktif -> `/app/*`, `invited` -> `/app/dashboard`, `unassigned` -> `/bergabung`).
 * - Pengguna yang diblokir (`disabled` atau `school_staff` pada tenant tidak aktif)
 *   TIDAK di-redirect agar tidak memicu infinite loop; halaman menampilkan info akun & tombol ganti akun.
 */
async function resolveExistingSessionOnMasuk(
  safeNext: string
): Promise<BlockedSessionInfo | null> {
  const session = await getServerSession();
  if (!session) {
    return null;
  }

  const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
  if (isAdmin) {
    redirect(resolveRoleRedirectTarget("super_admin", safeNext));
  }

  if (!hasDatabaseUrl()) {
    return null;
  }

  let row:
    | {
        school_id: string | null;
        role: "school_admin" | "school_staff" | null;
        member_status: "active" | "disabled" | null;
        school_status: "trial" | "active" | "expired" | "suspended" | null;
        trial_ends_at: Date | null;
        trial_print_count: number | null;
        sub_id: string | null;
        sub_status: "trial" | "active" | "expired" | "cancelled" | null;
        sub_source: "trial" | "payment" | "manual_adjustment" | null;
        sub_period_end: Date | null;
        feature_package_print: boolean | null;
        feature_email_send: boolean | null;
        trial_print_limit: number | null;
        has_pending_invitation: boolean;
      }
    | undefined;

  try {
    const result = await platformQuery<{
      school_id: string | null;
      role: "school_admin" | "school_staff" | null;
      member_status: "active" | "disabled" | null;
      school_status: "trial" | "active" | "expired" | "suspended" | null;
      trial_ends_at: Date | null;
      trial_print_count: number | null;
      sub_id: string | null;
      sub_status: "trial" | "active" | "expired" | "cancelled" | null;
      sub_source: "trial" | "payment" | "manual_adjustment" | null;
      sub_period_end: Date | null;
      feature_package_print: boolean | null;
      feature_email_send: boolean | null;
      trial_print_limit: number | null;
      has_pending_invitation: boolean;
    }>(
      ["memberships", "schools", "subscriptions", "plans", "invitations"],
      `select
         m.school_id,
         m.role,
         m.status as member_status,
         s.status as school_status,
         s.trial_ends_at,
         s.trial_print_count,
         sub.id as sub_id,
         sub.status as sub_status,
         sub.source as sub_source,
         sub.period_end as sub_period_end,
         p.feature_package_print,
         p.feature_email_send,
         p.trial_print_limit,
         exists(
           select 1 from invitations i
           where lower(i.email) = lower($2) and i.status = 'pending'
         ) as has_pending_invitation
       from (select 1) as _dummy
       left join memberships m on m.user_id = $1
       left join schools s on s.id = m.school_id
       left join subscriptions sub on sub.id = s.active_subscription_id
       left join plans p on p.id = sub.plan_id
       limit 1`,
      [session.user.id, session.user.email]
    );
    row = result.rows[0];
  } catch {
    // Jika query DB sementara gagal, biarkan halaman `/masuk` tetap dapat diakses
    return null;
  }

  if (row?.member_status === "disabled") {
    return { reason: "disabled", user: session.user };
  }

  if (row?.school_id && row.role && row.school_status) {
    if (row.role === "school_staff") {
      const tenantState = computeTenantState(
        {
          schoolId: row.school_id,
          schoolStatus: row.school_status,
          trialEndsAt: row.trial_ends_at ? new Date(row.trial_ends_at) : null,
          trialPrintCount: row.trial_print_count ?? 0,
          trialPrintLimit: row.trial_print_limit ?? 3,
          activeSubscription:
            row.sub_id && row.sub_status && row.sub_source && row.sub_period_end
              ? {
                  id: row.sub_id,
                  status: row.sub_status,
                  source: row.sub_source,
                  periodEnd: new Date(row.sub_period_end),
                  featurePackagePrint: Boolean(row.feature_package_print),
                  featureEmailSend: Boolean(row.feature_email_send),
                }
              : null,
        },
        new Date()
      );

      if (tenantState.forceLogoutStaff) {
        return { reason: "tenant_inactive", user: session.user };
      }
    }

    redirect(resolveRoleRedirectTarget(row.role, safeNext));
  }

  if (row?.has_pending_invitation) {
    redirect(resolveRoleRedirectTarget("invited", safeNext));
  }

  redirect(resolveRoleRedirectTarget("unassigned", safeNext));
}

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{
    reason?: string | string[];
    next?: string | string[];
    error?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const safeNext = sanitizeNextPath(params.next);

  const blockedSession = await resolveExistingSessionOnMasuk(safeNext);

  let platformName = "BOSAPP";
  let logoUrl: string | null = null;
  if (hasDatabaseUrl()) {
    try {
      const settings = await getPlatformSettings();
      if (settings) {
        platformName = settings.platformName || "BOSAPP";
        logoUrl = getPublicStorageUrl(settings.logoPath);
      }
    } catch {
      // Fallback aman ke identitas default BOSAPP
    }
  }

  const brandInitials = getBrandInitials(platformName);
  const alert = resolveMasukAlert(params, blockedSession?.reason);
  const alertTone = alert ? ALERT_TONE_CLASSES[alert.tone] : null;

  return (
    <main className="min-h-screen supports-[min-height:100dvh]:min-h-[100dvh] flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-primary-900 via-primary-800 to-neutral-900 overflow-x-clip">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-scale-in">
        {/* Panel Masuk Google — tampil lebih dulu di mobile agar form & alert langsung terlihat */}
        <div className="order-1 md:order-2 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          {/* Header identitas ringkas khusus mobile */}
          <div className="md:hidden mb-6 pb-4 border-b border-neutral-100 flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center overflow-hidden shadow-sm ${
                  logoUrl
                    ? "bg-white ring-1 ring-neutral-200"
                    : "bg-gradient-primary text-white font-bold text-xs"
                }`}
              >
                <BrandLogoImage
                  src={logoUrl}
                  alt={platformName}
                  fallbackText={brandInitials}
                  fallbackClassName={logoUrl ? "text-primary font-bold text-sm" : ""}
                />
              </div>
              <span className="text-base font-bold tracking-tight text-neutral-900 truncate">
                {platformName}
              </span>
            </Link>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 text-[11px] font-semibold shrink-0">
              <IconShieldCheck className="w-3.5 h-3.5" />
              <span>Google OAuth</span>
            </span>
          </div>

          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
              Masuk ke {platformName}
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">
              {blockedSession
                ? "Akun Google Anda sedang terhubung namun akses ke ruang kerja sekolah sedang dibatasi."
                : "Gunakan akun Google Anda untuk masuk. Tidak diperlukan kata sandi tambahan."}
            </p>
          </div>

          {alert && alertTone && (
            <div
              role="alert"
              className={`mb-6 p-3.5 rounded-xl border flex items-start gap-3 text-sm ${alertTone.box}`}
            >
              <span
                className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center mt-0.5 ${alertTone.iconWrap}`}
              >
                {alert.tone === "info" ? (
                  <IconInfo className="w-4 h-4" />
                ) : (
                  <IconAlertTriangle className="w-4 h-4" />
                )}
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className={`font-semibold leading-snug ${alertTone.title}`}>
                  {alert.title}
                </p>
                <p className="text-xs sm:text-sm leading-relaxed break-words opacity-95">
                  {alert.message}
                </p>
              </div>
            </div>
          )}

          {blockedSession ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/90 text-xs sm:text-sm">
                <p className="text-neutral-500 text-xs font-medium">
                  Akun Google saat ini
                </p>
                <p className="font-semibold text-neutral-900 truncate mt-0.5">
                  {blockedSession.user.name}
                </p>
                <p
                  className="text-neutral-600 text-xs truncate"
                  title={blockedSession.user.email}
                >
                  {blockedSession.user.email}
                </p>
              </div>
              <SwitchAccountButton />
            </div>
          ) : (
            <GoogleSignInButton callbackURL={safeNext} />
          )}

          <div className="mt-6 pt-5 border-t border-neutral-100 text-center space-y-3">
            <p className="text-xs sm:text-sm text-neutral-600">
              Sekolah atau madrasah Anda belum terdaftar?{" "}
              <Link
                href="/daftar"
                className="font-semibold text-primary hover:text-primary-700 hover:underline underline-offset-2"
              >
                Daftarkan sekolah baru
              </Link>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-neutral-500">
              {LEGAL_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={`${item.href}?from=/masuk`}
                  className="hover:text-neutral-800 hover:underline underline-offset-2 py-1"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="pt-1">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
              >
                <IconArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke beranda</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Panel Hero Edukatif (kiri di desktop, bawah di mobile) */}
        <div className="order-2 md:order-1 bg-gradient-hero text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-sky-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-indigo-400/20 blur-3xl"
          />

          <div className="relative z-10">
            <Link
              href="/"
              className="hidden md:inline-flex items-center gap-2.5 group"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm overflow-hidden transition-transform group-hover:scale-105 ${
                  logoUrl
                    ? "bg-white/95 shadow-sm"
                    : "bg-white/15 backdrop-blur-sm border border-white/25"
                }`}
              >
                <BrandLogoImage
                  src={logoUrl}
                  alt={platformName}
                  fallbackText={brandInitials}
                  fallbackClassName={logoUrl ? "text-primary font-bold text-sm" : ""}
                />
              </div>
              <span className="text-xl font-bold tracking-tight">
                {platformName}
              </span>
            </Link>

            <h1 className="md:mt-8 text-xl sm:text-2xl lg:text-[1.75rem] font-bold leading-snug tracking-tight">
              Administrasi SPJ Dana BOS yang Rapi &amp; Tersinkron
            </h1>
            <p className="mt-3 text-sm text-indigo-100 leading-relaxed">
              Satu tempat untuk menyusun 10 tipe dokumen pengadaan BOS dari Surat
              Pesanan hingga Surat Tanda Terima dengan format cetak F4/Folio.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-indigo-50">
              <li className="flex items-start gap-2.5">
                <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
                <span>
                  Penomoran otomatis anti-duplikat &amp; rantai autofill terpadu
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
                <span>
                  Isolasi data per sekolah/madrasah dengan akses peran jelas
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
                <span>
                  Cetak Paket satu rantai pengadaan &amp; kirim PDF ke email
                </span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 mt-6 md:mt-8 pt-5 border-t border-white/15 flex items-center gap-2.5 text-xs text-indigo-100">
            <IconShield className="w-4 h-4 shrink-0 text-sky-300" />
            <span>
              Demi keamanan, sesi aktif berlaku tepat <strong>2 jam</strong> sejak
              masuk.
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}

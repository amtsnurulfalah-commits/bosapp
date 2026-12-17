import { Hero } from "@/components/landing/Hero";
import { DocumentsOverview } from "@/components/landing/DocumentsOverview";
import { ChainFlow } from "@/components/landing/ChainFlow";
import { Pricing } from "@/components/landing/Pricing";
import { About } from "@/components/landing/About";
import { Features } from "@/components/landing/Features";
import { Faq } from "@/components/landing/Faq";
import { CtaSections } from "@/components/landing/CtaSections";
import type { LandingViewerContext } from "@/components/landing/types";
import { hasDatabaseUrl } from "@/lib/db/pool";
import { platformQuery } from "@/lib/db/platform";
import {
  getPlatformSettings,
  listPlans,
  type PlanRecord,
} from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";
import { checkIsSuperAdmin, getServerSession } from "@/lib/session";

const FALLBACK_PLANS: PlanRecord[] = [
  {
    id: "fallback-trial",
    name: "Coba Gratis",
    priceIdr: 0,
    durationUnit: "day",
    durationValue: 7,
    accountLimit: 1,
    featurePackagePrint: false,
    featureEmailSend: false,
    emailQuotaSingle: 0,
    emailQuotaPackage: 0,
    renewalDiscountPercent: 0,
    displayOrder: 0,
    visibleOnLanding: true,
    isTrial: true,
    trialPrintLimit: 3,
    archivedAt: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
  {
    id: "fallback-monthly",
    name: "Paket Bulanan",
    priceIdr: 150000,
    durationUnit: "month",
    durationValue: 1,
    accountLimit: 3,
    featurePackagePrint: true,
    featureEmailSend: true,
    emailQuotaSingle: 20,
    emailQuotaPackage: 5,
    renewalDiscountPercent: 10,
    displayOrder: 1,
    visibleOnLanding: true,
    isTrial: false,
    trialPrintLimit: null,
    archivedAt: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
  {
    id: "fallback-yearly",
    name: "Paket Tahunan",
    priceIdr: 1500000,
    durationUnit: "month",
    durationValue: 12,
    accountLimit: 10,
    featurePackagePrint: true,
    featureEmailSend: true,
    emailQuotaSingle: 200,
    emailQuotaPackage: 50,
    renewalDiscountPercent: 15,
    displayOrder: 2,
    visibleOnLanding: true,
    isTrial: false,
    trialPrintLimit: null,
    archivedAt: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
];

/**
 * Resolusi peran & tujuan navigasi pengunjung Beranda secara READ-ONLY
 * (tidak melakukan mutasi keanggotaan/undangan maupun revalidateTag saat GET render).
 */
async function resolveLandingViewerContext(): Promise<LandingViewerContext> {
  const session = await getServerSession();
  if (!session) {
    return {
      role: "guest",
      isAuthenticated: false,
      dashboardHref: "/app/dashboard",
      dashboardLabel: "Buka Aplikasi",
    };
  }

  const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
  if (isAdmin) {
    return {
      role: "super_admin",
      isAuthenticated: true,
      dashboardHref: "/admin",
      dashboardLabel: "Panel Super Admin",
    };
  }

  if (!hasDatabaseUrl()) {
    return {
      role: "unassigned",
      isAuthenticated: true,
      dashboardHref: "/daftar",
      dashboardLabel: "Lanjutkan Pendaftaran",
    };
  }

  try {
    const { rows } = await platformQuery<{
      role: "school_admin" | "school_staff" | null;
      status: "active" | "disabled" | null;
      has_pending_invitation: boolean;
    }>(
      ["memberships", "invitations"],
      `select
         m.role,
         m.status,
         exists(
           select 1 from invitations i
           where lower(i.email) = lower($2) and i.status = 'pending'
         ) as has_pending_invitation
       from (select 1) as _dummy
       left join memberships m on m.user_id = $1
       limit 1`,
      [session.user.id, session.user.email]
    );

    const row = rows[0];
    if (row?.status === "disabled") {
      return {
        role: "disabled",
        isAuthenticated: true,
        dashboardHref: "/masuk?reason=disabled",
        dashboardLabel: "Akun Dinonaktifkan",
      };
    }

    if (row?.role === "school_admin") {
      return {
        role: "school_admin",
        isAuthenticated: true,
        dashboardHref: "/app/dashboard",
        dashboardLabel: "Buka Aplikasi",
      };
    }

    if (row?.role === "school_staff") {
      return {
        role: "school_staff",
        isAuthenticated: true,
        dashboardHref: "/app/dashboard",
        dashboardLabel: "Buka Aplikasi",
      };
    }

    if (row?.has_pending_invitation) {
      return {
        role: "invited",
        isAuthenticated: true,
        dashboardHref: "/app/dashboard",
        dashboardLabel: "Terima Undangan",
      };
    }
  } catch {
    // Jika query gagal sementara, fallback aman ke alur aplikasi
    return {
      role: "unassigned",
      isAuthenticated: true,
      dashboardHref: "/app/dashboard",
      dashboardLabel: "Buka Aplikasi",
    };
  }

  return {
    role: "unassigned",
    isAuthenticated: true,
    dashboardHref: "/daftar",
    dashboardLabel: "Lanjutkan Pendaftaran",
  };
}

export default async function HomePage() {
  let plans: PlanRecord[] = FALLBACK_PLANS;
  let platformName = "BOSAPP";
  let logoUrl: string | null = null;

  const [viewer] = await Promise.all([
    resolveLandingViewerContext(),
    (async () => {
      if (!hasDatabaseUrl()) return;
      try {
        const [dbPlans, settings] = await Promise.all([
          listPlans({ onlyLanding: true }),
          getPlatformSettings(),
        ]);
        if (dbPlans.length > 0) plans = dbPlans;
        if (settings) {
          platformName = settings.platformName || "BOSAPP";
          logoUrl = getPublicStorageUrl(settings.logoPath);
        }
      } catch {
        // Gunakan fallback saat database belum diinisialisasi
      }
    })(),
  ]);

  const trialPlan = plans.find((p) => p.isTrial);
  const trialDays =
    trialPlan && trialPlan.durationUnit === "day" && trialPlan.durationValue > 0
      ? trialPlan.durationValue
      : 7;
  const trialPrintLimit = trialPlan?.trialPrintLimit ?? 3;

  const hasTenantOrUsedTrial =
    viewer.role === "super_admin" ||
    viewer.role === "school_admin" ||
    viewer.role === "school_staff" ||
    viewer.role === "disabled";

  return (
    <main className="min-h-screen flex flex-col">
      <Hero
        platformName={platformName}
        logoUrl={logoUrl}
        isAuthenticated={viewer.isAuthenticated}
        dashboardHref={viewer.dashboardHref}
        dashboardLabel={viewer.dashboardLabel}
        viewerRole={viewer.role}
        trialDays={trialDays}
      />
      <DocumentsOverview />
      <ChainFlow />
      <Pricing
        plans={plans}
        hasTenantOrUsedTrial={hasTenantOrUsedTrial}
        viewerRole={viewer.role}
        trialDays={trialDays}
      />
      <About />
      <Features />
      <Faq trialDays={trialDays} trialPrintLimit={trialPrintLimit} />
      <CtaSections
        platformName={platformName}
        isAuthenticated={viewer.isAuthenticated}
        dashboardHref={viewer.dashboardHref}
        dashboardLabel={viewer.dashboardLabel}
        viewerRole={viewer.role}
      />
    </main>
  );
}

import { Hero } from "@/components/landing/Hero";
import { DocumentsOverview } from "@/components/landing/DocumentsOverview";
import { ChainFlow } from "@/components/landing/ChainFlow";
import { Pricing } from "@/components/landing/Pricing";
import { About } from "@/components/landing/About";
import { Features } from "@/components/landing/Features";
import { Faq } from "@/components/landing/Faq";
import { CtaSections } from "@/components/landing/CtaSections";
import { hasDatabaseUrl } from "@/lib/db/pool";
import {
  getPlatformSettings,
  listPlans,
  type PlanRecord,
} from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";
import { checkIsSuperAdmin, getServerSession } from "@/lib/session";
import { resolvePostLoginMembership } from "@/lib/users/on-login";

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
    createdAt: new Date(),
    updatedAt: new Date(),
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
    createdAt: new Date(),
    updatedAt: new Date(),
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export default async function HomePage() {
  let plans: PlanRecord[] = FALLBACK_PLANS;
  let platformName = "BOSAPP";
  let logoUrl: string | null = null;

  if (hasDatabaseUrl()) {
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
  }

  const session = await getServerSession();
  let isAuthenticated = false;
  let dashboardHref = "/app/dashboard";
  let hasTenantOrUsedTrial = false;

  if (session) {
    isAuthenticated = true;
    const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
    if (isAdmin) {
      dashboardHref = "/admin";
      hasTenantOrUsedTrial = true;
    } else if (hasDatabaseUrl()) {
      const res = await resolvePostLoginMembership(
        session.user.id,
        session.user.email
      ).catch(() => null);
      if (res?.kind === "member") {
        hasTenantOrUsedTrial = true;
      }
    }
  }

  return (
    <main className="min-h-screen flex flex-col">
      <Hero
        platformName={platformName}
        logoUrl={logoUrl}
        isAuthenticated={isAuthenticated}
        dashboardHref={dashboardHref}
      />
      <DocumentsOverview />
      <ChainFlow />
      <Pricing plans={plans} hasTenantOrUsedTrial={hasTenantOrUsedTrial} />
      <About />
      <Features />
      <Faq />
      <CtaSections
        platformName={platformName}
        isAuthenticated={isAuthenticated}
        dashboardHref={dashboardHref}
      />
    </main>
  );
}

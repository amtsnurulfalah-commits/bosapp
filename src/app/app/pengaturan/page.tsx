import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireTenantSession } from "@/lib/session";
import { getTenantSettingsBundle } from "@/lib/tenant/queries";
import { getPublicStorageUrl } from "@/lib/storage";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { KopSection } from "@/components/settings/KopSection";
import { NumberingSection } from "@/components/settings/NumberingSection";
import { LegalConsentSection } from "@/components/settings/LegalConsentSection";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default async function PengaturanPage() {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    redirect("/app/dashboard");
  }

  const bundle = await getTenantSettingsBundle(ctx.user.id, ctx.schoolId);
  if (!bundle) {
    redirect("/app/dashboard");
  }

  const logoLeftUrl = getPublicStorageUrl(bundle.school.logoLeftPath);
  const logoRightUrl = getPublicStorageUrl(bundle.school.logoRightPath);

  return (
    <div className="space-y-6 animate-slide-up max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Pengaturan Sekolah</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Kelola profil satuan pendidikan, KOP surat &amp; logo, serta format penomoran 10 tipe dokumen.
        </p>
      </div>

      <ProfileSection school={bundle.school} />

      <KopSection
        school={bundle.school}
        initialLogoLeftUrl={logoLeftUrl}
        initialLogoRightUrl={logoRightUrl}
      />

      <NumberingSection
        initialTemplates={bundle.templates}
        schoolCode={bundle.school.schoolCode}
        timezone={bundle.school.timezone}
      />

      <LegalConsentSection
        legalAcceptedAt={bundle.school.legalAcceptedAt}
        legalAcceptedVersion={bundle.school.legalAcceptedVersion}
        timezone={bundle.school.timezone}
      />
    </div>
  );
}

import React from "react";
import Link from "next/link";
import type { LegalPlatformContext } from "@/lib/legal-platform";
import { BrandLogoImage } from "@/components/ui/BrandLogoImage";
import {
  getBrandInitials,
  LEGAL_LINKS,
} from "@/components/layout/navigation-config";
import {
  IconExternalLink,
  IconGlobe,
  IconMail,
  IconMapPin,
  IconPhone,
} from "@/components/ui/Icons";
import { LegalBackButton } from "./LegalBackButton";

export interface LegalSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalPageShellProps {
  activeHref: "/syarat-ketentuan" | "/kebijakan-privasi" | "/keamanan-data";
  badge: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: LegalSection[];
  platform: LegalPlatformContext;
  safeFrom: string | null;
}

export function LegalPageShell({
  activeHref,
  badge,
  title,
  subtitle,
  effectiveDate,
  sections,
  platform,
  safeFrom,
}: LegalPageShellProps) {
  const fromQuery = safeFrom ? `?from=${encodeURIComponent(safeFrom)}` : "";

  return (
    <div className="min-h-screen supports-[min-height:100dvh]:min-h-[100dvh] flex flex-col overflow-x-clip">
      {/* Header Sticky */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center shadow-sm overflow-hidden ${
                platform.logoUrl
                  ? "bg-white ring-1 ring-neutral-200"
                  : "bg-gradient-primary text-white font-bold text-sm"
              }`}
            >
              <BrandLogoImage
                src={platform.logoUrl}
                alt={platform.platformName}
                fallbackText={getBrandInitials(platform.platformName)}
                fallbackClassName={
                  platform.logoUrl ? "text-primary font-bold text-sm" : ""
                }
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-neutral-900 leading-none truncate">
                {platform.platformName}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                Pusat Legal &amp; Kepercayaan
              </p>
            </div>
          </Link>

          <LegalBackButton safeFrom={safeFrom} />
        </div>
      </header>

      {/* Hero & Tab Navigasi 3 Dokumen Legal */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-12 flex-1 space-y-6">
        <section className="rounded-3xl bg-gradient-hero text-white p-6 sm:p-10 shadow-glow space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              {badge}
            </span>
            <span className="text-xs text-indigo-100/90">
              Berlaku efektif: {effectiveDate}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-indigo-100 max-w-3xl text-justify leading-relaxed">
            {subtitle}
          </p>
        </section>

        {/* Tab navigasi silang antar 3 dokumen legal */}
        <nav
          aria-label="Navigasi dokumen legal"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-white border border-neutral-200/80 shadow-card"
        >
          {LEGAL_LINKS.map((item) => {
            const active = item.href === activeHref;
            return (
              <Link
                key={item.href}
                href={`${item.href}${fromQuery}`}
                aria-current={active ? "page" : undefined}
                className={`text-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Konten 2 Kolom: TOC Sticky (Kiri) + Pasal-Pasal (Kanan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Daftar Isi (Desktop Sticky) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl bg-white border border-neutral-200/80 shadow-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Daftar Isi
            </h2>
            <ol className="space-y-1.5 text-sm">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="flex items-start gap-2.5 px-2.5 py-1.5 rounded-lg text-neutral-600 hover:bg-primary-light/60 hover:text-primary-700 transition-colors"
                  >
                    <span className="text-xs font-bold text-primary/80 tabular-nums mt-0.5 shrink-0">
                      {sec.number}.
                    </span>
                    <span className="leading-snug">{sec.title}</span>
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#kontak-resmi"
                  className="flex items-start gap-2.5 px-2.5 py-1.5 rounded-lg text-neutral-600 hover:bg-primary-light/60 hover:text-primary-700 transition-colors"
                >
                  <span className="text-xs font-bold text-primary/80 tabular-nums mt-0.5 shrink-0">
                    {sections.length + 1}.
                  </span>
                  <span className="leading-snug">Kontak &amp; Media Sosial Resmi</span>
                </a>
              </li>
            </ol>
          </aside>

          {/* Pasal-Pasal Dokumen */}
          <article className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl bg-white border border-neutral-200/80 shadow-card p-6 sm:p-8 space-y-8">
              {sections.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="scroll-mt-24 space-y-3 pb-6 border-b border-neutral-100 last:border-b-0 last:pb-0"
                >
                  <h2 className="text-lg sm:text-xl font-bold text-neutral-900 flex items-baseline gap-2.5">
                    <span className="text-sm font-bold px-2 py-0.5 rounded-lg bg-primary-light text-primary-700 tabular-nums shrink-0">
                      {sec.number}
                    </span>
                    <span>{sec.title}</span>
                  </h2>
                  <div className="space-y-3 text-sm sm:text-[15px] text-neutral-700 leading-relaxed text-justify">
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="list-disc pl-5 space-y-2 text-sm sm:text-[15px] text-neutral-700 leading-relaxed text-justify pt-1">
                      {sec.bullets.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* Kartu Kontak Resmi & Media Sosial dari Database */}
            <section
              id="kontak-resmi"
              className="scroll-mt-24 rounded-2xl bg-white border border-neutral-200/80 shadow-card p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-neutral-900">
                  Kontak &amp; Media Sosial Resmi {platform.platformName}
                </h2>
                <p className="text-sm text-neutral-600 text-justify leading-relaxed">
                  Apabila Anda memiliki pertanyaan, masukan, permintaan terkait data pribadi, atau laporan keamanan terkait layanan {platform.platformName}, silakan hubungi kami melalui saluran resmi berikut:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <a
                  href={`mailto:${platform.supportEmail}`}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 hover:border-primary/40 hover:bg-primary-light/30 transition-colors"
                >
                  <span className="w-8 h-8 rounded-lg bg-primary-light text-primary-700 flex items-center justify-center shrink-0">
                    <IconMail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Email Dukungan
                    </p>
                    <p className="text-xs font-semibold text-neutral-900 break-all mt-0.5">
                      {platform.supportEmail}
                    </p>
                  </div>
                </a>

                {platform.supportWhatsapp && (
                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80">
                    <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <IconPhone className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        WhatsApp / Telepon
                      </p>
                      <p className="text-xs font-semibold text-neutral-900 mt-0.5">
                        {platform.supportWhatsapp}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80">
                  <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                    <IconMapPin className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Domisili
                    </p>
                    <p className="text-xs font-semibold text-neutral-900 break-words mt-0.5">
                      {platform.supportAddress}
                    </p>
                  </div>
                </div>
              </div>

              {platform.socialLinks.length > 0 && (
                <div className="pt-3 border-t border-neutral-100 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    Media Sosial Resmi
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {platform.socialLinks.map((soc) => (
                      <a
                        key={soc.id}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/80 text-xs font-semibold text-neutral-700 hover:text-primary hover:border-primary/40 hover:bg-primary-light/40 transition-colors"
                      >
                        <IconGlobe className="w-3.5 h-3.5 text-primary/80" />
                        <span>{soc.label}</span>
                        <IconExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </article>
        </div>
      </div>

      {/* Footer Ringkas Halaman Legal */}
      <footer className="border-t border-neutral-200/80 bg-white/80 py-5 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500">
          <p className="font-semibold text-neutral-700">
            &copy; {new Date().getFullYear()} {platform.platformName}. Seluruh hak cipta dilindungi.
          </p>
          <div className="flex items-center gap-3">
            {LEGAL_LINKS.map((item) => (
              <Link
                key={item.href}
                href={`${item.href}${fromQuery}`}
                className={
                  item.href === activeHref
                    ? "font-semibold text-primary"
                    : "hover:text-primary transition-colors"
                }
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

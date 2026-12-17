import { hasDatabaseUrl } from "@/lib/db/pool";
import {
  getPlatformSettings,
  type SocialLinkItem,
} from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";

/**
 * Versi aktif dokumen legal (Syarat & Ketentuan, Kebijakan Privasi, Keamanan Data)
 * yang dicatat pada jejak audit persetujuan sekolah (UU PDP).
 */
export const CURRENT_LEGAL_VERSION = "2026-12";

export interface LegalPlatformContext {
  platformName: string;
  logoUrl: string | null;
  supportEmail: string;
  supportWhatsapp: string | null;
  supportAddress: string;
  socialLinks: SocialLinkItem[];
}

const DEFAULT_SOCIAL_PLACEHOLDERS: SocialLinkItem[] = [
  {
    id: "placeholder-facebook",
    platform: "facebook",
    label: "Facebook",
    url: "https://facebook.com/bosapp.id",
  },
  {
    id: "placeholder-instagram",
    platform: "instagram",
    label: "Instagram",
    url: "https://instagram.com/bosapp.id",
  },
  {
    id: "placeholder-youtube",
    platform: "youtube",
    label: "YouTube",
    url: "https://youtube.com/@bosapp",
  },
];

export async function getLegalPlatformContext(): Promise<LegalPlatformContext> {
  let platformName = "BOSAPP";
  let logoUrl: string | null = null;
  let supportEmail: string | null = null;
  let supportWhatsapp: string | null = null;
  let supportAddress: string | null = null;
  let socialLinks: SocialLinkItem[] = [];

  if (hasDatabaseUrl()) {
    try {
      const settings = await getPlatformSettings();
      if (settings) {
        platformName = settings.platformName || "BOSAPP";
        logoUrl = settings.logoPath ? getPublicStorageUrl(settings.logoPath) : null;
        supportEmail = settings.supportEmail;
        supportWhatsapp = settings.supportWhatsapp;
        supportAddress = settings.supportAddress;
        socialLinks = settings.socialLinks ?? [];
      }
    } catch {
      // Gunakan fallback placeholder saat database belum siap/dimigrasi
    }
  }

  return {
    platformName,
    logoUrl,
    supportEmail: supportEmail || "support@bosapp.id",
    supportWhatsapp: supportWhatsapp || "+62 812-0000-0000",
    supportAddress: supportAddress || "Indonesia",
    socialLinks: socialLinks.length > 0 ? socialLinks : DEFAULT_SOCIAL_PLACEHOLDERS,
  };
}

export function sanitizeInternalFrom(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 256) return null;
  // Hanya izinkan path relatif internal (diawali satu '/', tanpa '//', backslash, atau karakter kontrol)
  if (!/^\/(?!\/)/.test(trimmed)) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return null;
  return trimmed;
}

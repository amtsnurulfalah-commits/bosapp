import { DOCUMENT_TYPE_META, isValidDocumentType, type DocumentType } from "@/lib/documents/types";
import type { EffectiveTenantStatus } from "@/lib/tenant-state";

export interface TenantDocumentPhaseGroup {
  id: string;
  label: string;
  types: readonly DocumentType[];
}

export const TENANT_DOCUMENT_PHASES: readonly TenantDocumentPhaseGroup[] = [
  {
    id: "phase-order-offer",
    label: "Pemesanan & Penawaran",
    types: ["SuratPesanan", "SuratPenawaran"],
  },
  {
    id: "phase-negotiation-approval",
    label: "Negosiasi & Persetujuan",
    types: [
      "SuratPermintaanPenurunanHarga",
      "BeritaAcaraKlarifikasiNegosiasiHarga",
      "SuratPenawaranHargaRevisi",
      "SuratPersetujuanPemesanan",
    ],
  },
  {
    id: "phase-billing-handover",
    label: "Penagihan & Serah Terima",
    types: [
      "SuratTagihan",
      "BeritaAcaraSerahTerima",
      "Kuitansi",
      "SuratTandaTerima",
    ],
  },
];

export type AdminNavIconKey =
  | "building"
  | "credit-card"
  | "shield"
  | "package"
  | "sliders"
  | "settings";

export interface AdminNavItemConfig {
  href: string;
  label: string;
  icon: AdminNavIconKey;
  exact?: boolean;
  showPendingBadge?: boolean;
}

export interface AdminNavGroupConfig {
  id: string;
  label: string;
  items: readonly AdminNavItemConfig[];
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroupConfig[] = [
  {
    id: "admin-ops",
    label: "Operasional & Tenant",
    items: [
      { href: "/admin/tenant", label: "Daftar Tenant", icon: "building" },
      {
        href: "/admin/pembayaran",
        label: "Verifikasi Pembayaran",
        icon: "credit-card",
        showPendingBadge: true,
      },
      { href: "/admin/penyesuaian", label: "Penyesuaian Manual", icon: "shield" },
    ],
  },
  {
    id: "admin-catalog",
    label: "Katalog & Platform",
    items: [
      { href: "/admin/paket", label: "Katalog Paket", icon: "package" },
      { href: "/admin/kuota", label: "Harga Kuota", icon: "sliders" },
      { href: "/admin/pengaturan", label: "Pengaturan Platform", icon: "settings" },
    ],
  },
];

export interface TenantStatusSummary {
  status: EffectiveTenantStatus;
  endsAtIso: string | null;
  isReadOnly: boolean;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface ResolvedRouteMeta {
  title: string;
  breadcrumbs: BreadcrumbItem[];
}

const ADMIN_ROUTE_LABELS: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/tenant": "Daftar Tenant",
  "/admin/pembayaran": "Verifikasi Pembayaran",
  "/admin/penyesuaian": "Penyesuaian Manual",
  "/admin/paket": "Katalog Paket",
  "/admin/kuota": "Harga Kuota",
  "/admin/pengaturan": "Pengaturan Platform",
};

const TENANT_STATIC_LABELS: Record<string, string> = {
  "/app/dashboard": "Dashboard",
  "/app/pengaturan": "Pengaturan Sekolah",
  "/app/pengguna": "Manajemen Pengguna",
  "/app/langgananku": "Langgananku",
};

export function resolveRouteMeta(
  pathname: string,
  mode: "tenant" | "admin"
): ResolvedRouteMeta {
  if (mode === "admin") {
    if (pathname === "/admin") {
      return {
        title: "Dashboard Super Admin",
        breadcrumbs: [{ label: "Super Admin", href: "/admin" }, { label: "Dashboard" }],
      };
    }

    const matchedKey = Object.keys(ADMIN_ROUTE_LABELS).find(
      (key) => key !== "/admin" && (pathname === key || pathname.startsWith(`${key}/`))
    );
    const label = matchedKey ? ADMIN_ROUTE_LABELS[matchedKey] : "Panel Platform";
    return {
      title: label,
      breadcrumbs: [{ label: "Super Admin", href: "/admin" }, { label }],
    };
  }

  // Tenant routes (/app/*)
  if (TENANT_STATIC_LABELS[pathname]) {
    const label = TENANT_STATIC_LABELS[pathname];
    if (pathname === "/app/dashboard") {
      return {
        title: "Dashboard",
        breadcrumbs: [{ label: "Dashboard" }],
      };
    }
    return {
      title: label,
      breadcrumbs: [{ label: "Dashboard", href: "/app/dashboard" }, { label }],
    };
  }

  if (pathname.startsWith("/app/dokumen/")) {
    const segments = pathname.split("/").filter(Boolean);
    // segments: ["app", "dokumen", type, idOrBaru?, sunting?]
    const rawType = segments[2] ?? "";
    const meta = isValidDocumentType(rawType) ? DOCUMENT_TYPE_META[rawType] : null;
    const typeLabel = meta ? meta.label : "Dokumen";
    const typeHref = meta ? `/app/dokumen/${meta.type}` : "/app/dashboard";
    const fourth = segments[3];
    const fifth = segments[4];

    if (!fourth) {
      return {
        title: typeLabel,
        breadcrumbs: [
          { label: "Dashboard", href: "/app/dashboard" },
          { label: "Dokumen" },
          { label: typeLabel },
        ],
      };
    }

    if (fourth === "baru") {
      return {
        title: `Buat ${meta?.shortLabel ?? "Dokumen"}`,
        breadcrumbs: [
          { label: "Dashboard", href: "/app/dashboard" },
          { label: typeLabel, href: typeHref },
          { label: "Buat Baru" },
        ],
      };
    }

    if (fifth === "sunting") {
      return {
        title: `Sunting ${meta?.shortLabel ?? "Dokumen"}`,
        breadcrumbs: [
          { label: "Dashboard", href: "/app/dashboard" },
          { label: typeLabel, href: typeHref },
          { label: "Pratinjau", href: `${typeHref}/${fourth}` },
          { label: "Sunting" },
        ],
      };
    }

    return {
      title: `Pratinjau ${meta?.shortLabel ?? "Dokumen"}`,
      breadcrumbs: [
        { label: "Dashboard", href: "/app/dashboard" },
        { label: typeLabel, href: typeHref },
        { label: "Pratinjau & Cetak" },
      ],
    };
  }

  return {
    title: "Aplikasi Sekolah",
    breadcrumbs: [{ label: "Dashboard", href: "/app/dashboard" }],
  };
}

export function formatTenantStatusBadge(tenantStatus: TenantStatusSummary): {
  label: string;
  toneClass: string;
  dotClass: string;
} {
  const { status, endsAtIso } = tenantStatus;

  if (status === "suspended") {
    return {
      label: "Ditangguhkan",
      toneClass: "bg-error-light/90 text-error-700 border-error/25 hover:bg-error-light",
      dotClass: "bg-error",
    };
  }

  if (status === "expired") {
    return {
      label: "Kadaluarsa · Hanya Baca",
      toneClass: "bg-warning-light/90 text-warning-700 border-warning/30 hover:bg-warning-light",
      dotClass: "bg-warning",
    };
  }

  if (status === "trial") {
    let suffix = "";
    if (endsAtIso) {
      const diffMs = new Date(endsAtIso).getTime() - Date.now();
      const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      suffix = days > 0 ? ` · ${days} hari` : " · Hari terakhir";
    }
    return {
      label: `Trial${suffix}`,
      toneClass: "bg-info-light/90 text-info-700 border-info/25 hover:bg-info-light",
      dotClass: "bg-info",
    };
  }

  return {
    label: "Langganan Aktif",
    toneClass: "bg-success-light/90 text-success-700 border-success/25 hover:bg-success-light",
    dotClass: "bg-success",
  };
}

export const LEGAL_LINKS = [
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi" },
  { href: "/keamanan-data", label: "Keamanan Data" },
] as const;

export const APP_VERSION = "v0.1.0";

export function getBrandInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "BA";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

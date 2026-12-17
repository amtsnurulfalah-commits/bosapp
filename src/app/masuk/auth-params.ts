export type MasukAlertTone = "warning" | "error" | "info";

export interface MasukAlert {
  tone: MasukAlertTone;
  title: string;
  message: string;
}

export type MasukBlockedReason = "disabled" | "tenant_inactive";

export type MasukRedirectRole =
  | "super_admin"
  | "school_admin"
  | "school_staff"
  | "invited"
  | "unassigned";

const ALLOWED_NEXT_PREFIXES = ["/app", "/admin", "/daftar", "/bergabung"] as const;

const REASON_ALERTS: Record<string, MasukAlert> = {
  expired: {
    tone: "warning",
    title: "Sesi berakhir",
    message: "Sesi Anda telah berakhir, silakan masuk kembali.",
  },
  auth: {
    tone: "info",
    title: "Autentikasi diperlukan",
    message: "Silakan masuk terlebih dahulu untuk mengakses halaman tersebut.",
  },
  disabled: {
    tone: "error",
    title: "Akun dinonaktifkan",
    message: "Akun Anda dinonaktifkan oleh admin sekolah.",
  },
  tenant_inactive: {
    tone: "warning",
    title: "Langganan sekolah tidak aktif",
    message:
      "Masa langganan sekolah Anda sedang tidak aktif. Hubungi admin sekolah Anda.",
  },
};

const OAUTH_ERROR_ALERTS: Record<string, MasukAlert> = {
  access_denied: {
    tone: "info",
    title: "Masuk Google dibatalkan",
    message:
      "Anda membatalkan proses masuk menggunakan akun Google. Klik tombol di bawah jika ingin mencoba kembali.",
  },
  oauth_failed: {
    tone: "error",
    title: "Gagal masuk dengan Google",
    message:
      "Terjadi kendala saat memverifikasi akun Google Anda. Silakan coba lagi beberapa saat.",
  },
  state_mismatch: {
    tone: "warning",
    title: "Sesi autentikasi kedaluwarsa",
    message:
      "Permintaan masuk Google sudah kedaluwarsa. Silakan ulangi proses masuk.",
  },
};

export function pickFirstParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string" && item.trim().length > 0) {
        return item.trim();
      }
    }
  }
  return undefined;
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Validasi parameter `?next=` agar kebal terhadap Open Redirect (`//evil.com`,
 * `/\evil.com`, skema protokol, karakter kontrol), loop `/masuk`, dan endpoint `/api/*`.
 */
export function sanitizeNextPath(
  rawNext: string | string[] | undefined,
  fallback = "/app/dashboard"
): string {
  const candidate = pickFirstParam(rawNext);
  if (!candidate) return fallback;

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.startsWith("/\\") ||
    candidate.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(candidate)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate, "http://localhost");
  } catch {
    return fallback;
  }

  if (parsed.origin !== "http://localhost") {
    return fallback;
  }

  const pathname = parsed.pathname;
  if (matchesPrefix(pathname, "/masuk") || matchesPrefix(pathname, "/api")) {
    return fallback;
  }

  const isAllowed = ALLOWED_NEXT_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix)
  );
  if (!isAllowed) {
    return fallback;
  }

  return `${pathname}${parsed.search}`;
}

/**
 * Menentukan rute tujuan yang aman sesuai peran RBAC pengguna yang sudah login.
 */
export function resolveRoleRedirectTarget(
  role: MasukRedirectRole,
  safeNext: string
): string {
  switch (role) {
    case "super_admin":
      return matchesPrefix(safeNext.split("?")[0], "/admin")
        ? safeNext
        : "/admin";
    case "school_admin":
    case "school_staff":
      return matchesPrefix(safeNext.split("?")[0], "/app")
        ? safeNext
        : "/app/dashboard";
    case "invited":
      return "/app/dashboard";
    case "unassigned":
      return matchesPrefix(safeNext.split("?")[0], "/daftar")
        ? safeNext
        : "/bergabung";
  }
}

/**
 * Menentukan banner alert pada halaman `/masuk` dari alasan paksa server (RBAC),
 * query `?reason=`, atau query `?error=` dari callback OAuth.
 */
export function resolveMasukAlert(
  params: {
    reason?: string | string[];
    error?: string | string[];
  },
  forcedReason?: MasukBlockedReason
): MasukAlert | null {
  if (forcedReason) {
    return REASON_ALERTS[forcedReason];
  }

  const reason = pickFirstParam(params.reason);
  if (reason && REASON_ALERTS[reason]) {
    return REASON_ALERTS[reason];
  }

  const oauthError = pickFirstParam(params.error);
  if (oauthError) {
    return (
      OAUTH_ERROR_ALERTS[oauthError] ?? {
        tone: "error",
        title: "Gagal masuk dengan Google",
        message:
          "Autentikasi Google tidak dapat diselesaikan. Silakan coba lagi.",
      }
    );
  }

  return null;
}

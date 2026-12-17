export type MediaAccessDecision =
  | {
      allowed: true;
      access: "public";
      normalizedPath: string;
      contentType: string;
      immutable: boolean;
    }
  | {
      allowed: true;
      access: "payment_proof";
      schoolId: string;
      normalizedPath: string;
      contentType: string;
    }
  | {
      allowed: false;
      reason: string;
    };

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

const PLATFORM_LEGACY_RE = /^platform\/(logo|qris)\.(png|jpg|jpeg|webp)$/i;
const PLATFORM_VERSIONED_RE = /^platform\/(logo|qris)-\d+\.(png|jpg|jpeg|webp)$/i;
const SCHOOL_LOGO_RE =
  /^school\/([a-zA-Z0-9_-]{1,100})\/logos\/(left|right)-\d+\.(png|jpg|jpeg|webp)$/i;
const SCHOOL_PROOF_RE =
  /^school\/([a-zA-Z0-9_-]{1,100})\/payment-proofs\/([a-zA-Z0-9._-]{1,160})\.(png|jpg|jpeg|webp)$/i;

/**
 * Normalisasi dan klasifikasi path objek Storage untuk `/api/media/[...path]`.
 * Menolak path traversal, karakter kontrol, ekstensi non-gambar, dan file sensitif (mis. invoices/*.pdf).
 */
export function classifyMediaPath(rawPath: string): MediaAccessDecision {
  if (!rawPath || typeof rawPath !== "string") {
    return { allowed: false, reason: "Path media kosong." };
  }

  if (rawPath.includes("\\") || /[\u0000-\u001F\u007F]/.test(rawPath)) {
    return { allowed: false, reason: "Path media mengandung karakter tidak valid." };
  }

  const normalized = rawPath.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!normalized) {
    return { allowed: false, reason: "Path media kosong." };
  }

  const segments = normalized.split("/");
  if (segments.some((seg) => seg === "" || seg === "." || seg === "..")) {
    return { allowed: false, reason: "Path traversal ditolak." };
  }

  const versionedPlatform = PLATFORM_VERSIONED_RE.exec(normalized);
  if (versionedPlatform) {
    const ext = versionedPlatform[2].toLowerCase();
    return {
      allowed: true,
      access: "public",
      normalizedPath: normalized,
      contentType: EXT_TO_CONTENT_TYPE[ext],
      immutable: true,
    };
  }

  const legacyPlatform = PLATFORM_LEGACY_RE.exec(normalized);
  if (legacyPlatform) {
    const ext = legacyPlatform[2].toLowerCase();
    return {
      allowed: true,
      access: "public",
      normalizedPath: normalized,
      contentType: EXT_TO_CONTENT_TYPE[ext],
      immutable: false,
    };
  }

  const schoolLogo = SCHOOL_LOGO_RE.exec(normalized);
  if (schoolLogo) {
    const ext = schoolLogo[3].toLowerCase();
    return {
      allowed: true,
      access: "public",
      normalizedPath: normalized,
      contentType: EXT_TO_CONTENT_TYPE[ext],
      immutable: true,
    };
  }

  const schoolProof = SCHOOL_PROOF_RE.exec(normalized);
  if (schoolProof) {
    const schoolId = schoolProof[1];
    const ext = schoolProof[3].toLowerCase();
    return {
      allowed: true,
      access: "payment_proof",
      schoolId,
      normalizedPath: normalized,
      contentType: EXT_TO_CONTENT_TYPE[ext],
    };
  }

  return {
    allowed: false,
    reason: "Path tidak termasuk dalam daftar akses media yang diizinkan.",
  };
}

/**
 * Membangun URL proxy internal `/api/media/...` dengan encoding per-segmen yang aman.
 * Client-safe (tidak mengimpor modul server/env rahasia).
 */
export function buildMediaProxyUrl(objectPath: string | null | undefined): string | null {
  if (!objectPath) return null;
  const trimmed = objectPath.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\/+/, "");
  if (!cleanPath) return null;
  const encoded = cleanPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `/api/media/${encoded}`;
}

export function buildProtectedProofUrl(
  objectPath: string | null | undefined
): string | null {
  if (!objectPath) return null;
  const trimmed = objectPath.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/api/media/")) {
    return trimmed;
  }
  const decision = classifyMediaPath(trimmed);
  if (!decision.allowed || decision.access !== "payment_proof") {
    return null;
  }
  return buildMediaProxyUrl(decision.normalizedPath);
}

/**
 * Deteksi MIME gambar dari magic bytes agar file `.png` lama yang sebenarnya JPEG/WebP
 * tetap disajikan dengan `Content-Type` yang akurat.
 */
export function detectImageContentType(buffer: Buffer, fallback: string): string {
  if (buffer.length >= 4) {
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return "image/png";
    }
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return "image/jpeg";
    }
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return fallback;
}

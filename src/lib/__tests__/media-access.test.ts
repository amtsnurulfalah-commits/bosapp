import { describe, expect, it } from "vitest";
import {
  buildMediaProxyUrl,
  buildProtectedProofUrl,
  classifyMediaPath,
  detectImageContentType,
} from "../media-access";

describe("Klasifikasi & keamanan path /api/media", () => {
  it("mengizinkan aset platform lama dan bertimestamp sebagai akses publik", () => {
    const legacy = classifyMediaPath("platform/logo.png");
    expect(legacy).toEqual({
      allowed: true,
      access: "public",
      normalizedPath: "platform/logo.png",
      contentType: "image/png",
      immutable: false,
    });

    const versioned = classifyMediaPath("platform/qris-1734410000000.webp");
    expect(versioned).toEqual({
      allowed: true,
      access: "public",
      normalizedPath: "platform/qris-1734410000000.webp",
      contentType: "image/webp",
      immutable: true,
    });
  });

  it("mengizinkan logo KOP sekolah sebagai akses publik immutable", () => {
    const logo = classifyMediaPath("school/abc-123/logos/left-1734410000000.jpg");
    expect(logo).toEqual({
      allowed: true,
      access: "public",
      normalizedPath: "school/abc-123/logos/left-1734410000000.jpg",
      contentType: "image/jpeg",
      immutable: true,
    });
  });

  it("mengklasifikasikan bukti pembayaran sebagai akses terproteksi dengan schoolId", () => {
    const proof = classifyMediaPath(
      "school/sch_01/payment-proofs/sub-99-1734410000000.png"
    );
    expect(proof).toEqual({
      allowed: true,
      access: "payment_proof",
      schoolId: "sch_01",
      normalizedPath: "school/sch_01/payment-proofs/sub-99-1734410000000.png",
      contentType: "image/png",
    });
  });

  it("menolak path traversal, invoice PDF, SVG/HTML, dan path tidak dikenal", () => {
    expect(classifyMediaPath("../platform/logo.png").allowed).toBe(false);
    expect(classifyMediaPath("school/abc/logos/../../invoices/inv.pdf").allowed).toBe(
      false
    );
    expect(classifyMediaPath("school/abc/invoices/INV-001.pdf").allowed).toBe(false);
    expect(classifyMediaPath("platform/logo.svg").allowed).toBe(false);
    expect(classifyMediaPath("platform/logo.html").allowed).toBe(false);
    expect(classifyMediaPath("school/abc/logos/center-123.png").allowed).toBe(false);
    expect(classifyMediaPath("platform\\logo.png").allowed).toBe(false);
    expect(classifyMediaPath("").allowed).toBe(false);
  });

  it("mendeteksi Content-Type gambar dari magic bytes secara akurat", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBP");

    expect(detectImageContentType(png, "image/jpeg")).toBe("image/png");
    expect(detectImageContentType(jpg, "image/png")).toBe("image/jpeg");
    expect(detectImageContentType(webp, "image/png")).toBe("image/webp");
    expect(detectImageContentType(Buffer.from("unknown"), "image/png")).toBe(
      "image/png"
    );
  });

  it("membangun URL proxy media yang aman, idempoten, dan memvalidasi path bukti bayar", () => {
    expect(buildMediaProxyUrl("platform/logo-123.png")).toBe(
      "/api/media/platform/logo-123.png"
    );
    expect(buildMediaProxyUrl("/api/media/platform/logo-123.png")).toBe(
      "/api/media/platform/logo-123.png"
    );
    expect(buildMediaProxyUrl(null)).toBeNull();
    expect(buildMediaProxyUrl("   ")).toBeNull();

    expect(
      buildProtectedProofUrl("school/sch_01/payment-proofs/sub-1-123.jpg")
    ).toBe("/api/media/school/sch_01/payment-proofs/sub-1-123.jpg");
    expect(buildProtectedProofUrl("school/sch_01/invoices/INV-1.pdf")).toBeNull();
    expect(buildProtectedProofUrl("../secret.png")).toBeNull();
  });
});

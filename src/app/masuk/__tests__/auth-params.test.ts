import { describe, expect, it } from "vitest";
import {
  pickFirstParam,
  resolveMasukAlert,
  resolveRoleRedirectTarget,
  sanitizeNextPath,
} from "../auth-params";

describe("Halaman /masuk — sanitasi parameter & resolusi RBAC", () => {
  it("mengambil nilai string pertama dengan aman termasuk saat parameter berupa array", () => {
    expect(pickFirstParam("expired")).toBe("expired");
    expect(pickFirstParam(["  auth  ", "expired"])).toBe("auth");
    expect(pickFirstParam(["", "  "])).toBeUndefined();
    expect(pickFirstParam(undefined)).toBeUndefined();
  });

  it("menolak seluruh vektor Open Redirect, loop /masuk, dan rute /api", () => {
    expect(sanitizeNextPath("//evil.com")).toBe("/app/dashboard");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/app/dashboard");
    expect(sanitizeNextPath("https://evil.com/app")).toBe("/app/dashboard");
    expect(sanitizeNextPath("/app/dashboard\r\nSet-Cookie:a=b")).toBe("/app/dashboard");
    expect(sanitizeNextPath("/masuk")).toBe("/app/dashboard");
    expect(sanitizeNextPath("/masuk?reason=auth")).toBe("/app/dashboard");
    expect(sanitizeNextPath("/api/auth/sign-out")).toBe("/app/dashboard");
    expect(sanitizeNextPath("/tidak-dikenal")).toBe("/app/dashboard");
    expect(sanitizeNextPath(["//evil.com", "/app/dashboard"])).toBe("/app/dashboard");
  });

  it("menerima rute internal sah beserta query string-nya", () => {
    expect(sanitizeNextPath("/app/dokumen/SuratPesanan?q=kertas")).toBe(
      "/app/dokumen/SuratPesanan?q=kertas"
    );
    expect(sanitizeNextPath("/admin/pembayaran?status=pending")).toBe(
      "/admin/pembayaran?status=pending"
    );
    expect(sanitizeNextPath("/daftar")).toBe("/daftar");
    expect(sanitizeNextPath(["/app/pengaturan", "/admin"])).toBe("/app/pengaturan");
  });

  it("mengarahkan pengguna terautentikasi sesuai peran RBAC tanpa lintas area", () => {
    expect(resolveRoleRedirectTarget("super_admin", "/app/dashboard")).toBe("/admin");
    expect(resolveRoleRedirectTarget("super_admin", "/admin/tenant")).toBe("/admin/tenant");

    expect(resolveRoleRedirectTarget("school_admin", "/admin/tenant")).toBe(
      "/app/dashboard"
    );
    expect(resolveRoleRedirectTarget("school_admin", "/app/pengguna")).toBe(
      "/app/pengguna"
    );

    expect(resolveRoleRedirectTarget("school_staff", "/admin")).toBe("/app/dashboard");
    expect(resolveRoleRedirectTarget("school_staff", "/app/dokumen/Kuitansi")).toBe(
      "/app/dokumen/Kuitansi"
    );

    expect(resolveRoleRedirectTarget("invited", "/bergabung")).toBe("/app/dashboard");
    expect(resolveRoleRedirectTarget("unassigned", "/app/dashboard")).toBe("/bergabung");
    expect(resolveRoleRedirectTarget("unassigned", "/daftar")).toBe("/daftar");
  });

  it("memprioritaskan forcedReason server di atas query URL dan menangani error OAuth", () => {
    const forced = resolveMasukAlert({ reason: "auth" }, "disabled");
    expect(forced?.tone).toBe("error");
    expect(forced?.message).toMatch(/dinonaktifkan/i);

    const expired = resolveMasukAlert({ reason: "expired" });
    expect(expired?.tone).toBe("warning");

    const oauthDenied = resolveMasukAlert({ error: "access_denied" });
    expect(oauthDenied?.tone).toBe("info");
    expect(oauthDenied?.message).toMatch(/membatalkan/i);

    const oauthUnknown = resolveMasukAlert({ error: "unexpected_error" });
    expect(oauthUnknown?.tone).toBe("error");

    expect(resolveMasukAlert({})).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  AUTH_CONFIG_METADATA,
  assertNotPlatformEmailForTenant,
  isSuperAdminEmail,
} from "../auth";

describe("Konfigurasi Better Auth & pengamanan Super Admin", () => {
  it("mengunci sesi absolute 7200 detik dan hanya provider Google tanpa password/2FA", () => {
    expect(AUTH_CONFIG_METADATA.expiresIn).toBe(7200);
    expect(AUTH_CONFIG_METADATA.updateAge).toBe(0);
    expect(AUTH_CONFIG_METADATA.providers).toEqual(["google"]);
    expect(AUTH_CONFIG_METADATA.hasPasswordAuth).toBe(false);
    expect(AUTH_CONFIG_METADATA.hasTwoFactor).toBe(false);
    expect(AUTH_CONFIG_METADATA.googleScopes).toEqual(["openid", "email", "profile"]);
    expect(AUTH_CONFIG_METADATA.googleScopes.join(" ")).not.toMatch(/gmail/i);
  });

  it("mendeteksi SUPER_ADMIN_EMAILS secara case-insensitive dan menolak keanggotaan tenant", () => {
    const env = "Admin@Bosapp.id, owner@example.com ";
    expect(isSuperAdminEmail("admin@bosapp.id", env)).toBe(true);
    expect(isSuperAdminEmail("OWNER@EXAMPLE.COM", env)).toBe(true);
    expect(isSuperAdminEmail("guru@sekolah.sch.id", env)).toBe(false);

    expect(() => assertNotPlatformEmailForTenant("admin@bosapp.id", env)).toThrow(
      /platform/i
    );
    expect(() => assertNotPlatformEmailForTenant("guru@sekolah.sch.id", env)).not.toThrow();
  });
});

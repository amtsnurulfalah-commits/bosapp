import { describe, expect, it } from "vitest";
import {
  PLATFORM_TABLES,
  assertPlatformSqlAllowed,
  assertPlatformTable,
  isPlatformTable,
} from "../platform";

describe("PLATFORM_TABLES whitelist", () => {
  it("menerima seluruh tabel platform yang sah", () => {
    expect(PLATFORM_TABLES).not.toContain("documents");
    expect(isPlatformTable("plans")).toBe(true);
    expect(isPlatformTable("subscriptions")).toBe(true);
    expect(isPlatformTable("payment_submissions")).toBe(true);
    expect(isPlatformTable("schools")).toBe(true);
    expect(assertPlatformTable("platform_settings")).toBe("platform_settings");
  });

  it("menolak tabel documents dengan melempar galat eksplisit", () => {
    expect(isPlatformTable("documents")).toBe(false);
    expect(() => assertPlatformTable("documents")).toThrow(/ditolak/i);
    expect(() => assertPlatformTable("DOCUMENTS")).toThrow(/ditolak/i);
    expect(() => assertPlatformTable("unknown_table")).toThrow(/ditolak/i);
  });

  it("menolak query SQL yang menyinggung tabel documents meski tabel deklarasi valid", () => {
    expect(() =>
      assertPlatformSqlAllowed(
        "select s.id, d.id from schools s join documents d on d.school_id = s.id",
        ["schools"]
      )
    ).toThrow(/documents/i);

    expect(() =>
      assertPlatformSqlAllowed("select id, name from plans where visible_on_landing = true", [
        "plans",
      ])
    ).not.toThrow();
  });
});

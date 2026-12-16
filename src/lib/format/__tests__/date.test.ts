import { describe, expect, it } from "vitest";
import { formatDateID, getTenantMonthRoman, getTenantYear } from "../date";

describe("formatDateID & zona waktu tenant", () => {
  it("memformat tanggal ISO murni ke Bahasa Indonesia", () => {
    expect(formatDateID("2026-12-16", "Asia/Jakarta")).toBe("16 Desember 2026");
    expect(formatDateID("2026-01-05", "Asia/Makassar")).toBe("5 Januari 2026");
  });

  it("menghormati batas pergantian tahun/hari sesuai zona waktu tenant", () => {
    // 2026-12-31T16:30:00Z = 23:30 WIB (Asia/Jakarta, masih 31 Des 2026)
    // tetapi 01:30 WIT (Asia/Jayapura, sudah 1 Jan 2027)
    const instant = new Date("2026-12-31T16:30:00.000Z");

    expect(formatDateID(instant, "Asia/Jakarta")).toBe("31 Desember 2026");
    expect(getTenantYear(instant, "Asia/Jakarta")).toBe(2026);
    expect(getTenantMonthRoman(instant, "Asia/Jakarta")).toBe("XII");

    expect(formatDateID(instant, "Asia/Jayapura")).toBe("1 Januari 2027");
    expect(getTenantYear(instant, "Asia/Jayapura")).toBe(2027);
    expect(getTenantMonthRoman(instant, "Asia/Jayapura")).toBe("I");
  });
});

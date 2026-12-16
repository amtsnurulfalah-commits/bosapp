import { describe, expect, it } from "vitest";
import { addPlanDuration, formatPlanDuration, formatQuotaLabel } from "../plans";

describe("Helper katalog paket (plans.ts)", () => {
  it("memformat durasi hari dan bulan dengan benar", () => {
    expect(formatPlanDuration({ durationUnit: "day", durationValue: 7 })).toBe("7 hari");
    expect(formatPlanDuration({ durationUnit: "month", durationValue: 1 })).toBe("1 bulan");
    expect(formatPlanDuration({ durationUnit: "month", durationValue: 12 })).toBe("12 bulan");
  });

  it("memformat label kuota kirim email (null = tanpa batas, 0 = tidak tersedia)", () => {
    expect(formatQuotaLabel(null)).toBe("Tanpa batas");
    expect(formatQuotaLabel(0)).toBe("Tidak tersedia");
    expect(formatQuotaLabel(20)).toBe("20 kirim / periode");
  });

  it("menambahkan durasi hari dan bulan untuk aktivasi/perpanjangan langganan", () => {
    const base = new Date("2026-06-01T00:00:00.000Z");

    const plus7Days = addPlanDuration(base, { durationUnit: "day", durationValue: 7 });
    expect(plus7Days.toISOString()).toBe("2026-06-08T00:00:00.000Z");

    const plus1Month = addPlanDuration(base, { durationUnit: "month", durationValue: 1 });
    expect(plus1Month.toISOString()).toBe("2026-07-01T00:00:00.000Z");
  });
});

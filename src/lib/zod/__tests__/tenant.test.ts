import { describe, expect, it } from "vitest";
import {
  isValidNumberTemplate,
  registerTenantSchema,
  updateKopSchema,
  updateTenantProfileSchema,
  zodToFieldErrors,
} from "../tenant";

describe("Skema Zod tenant & batas LIMITS", () => {
  it("menolak NPSN bukan 8 digit numerik", () => {
    const res = registerTenantSchema.safeParse({
      institutionType: "school",
      name: "SDN 1",
      shortName: "SDN 1",
      npsn: "12345",
      timezone: "Asia/Jakarta",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(zodToFieldErrors(res.error).npsn).toMatch(/8 digit/i);
    }
  });

  it("mewajibkan NSM untuk madrasah dan memperbolehkan kosong untuk sekolah", () => {
    const madrasahMissingNsm = registerTenantSchema.safeParse({
      institutionType: "madrasah",
      name: "MTs Nurul Falah",
      shortName: "MTs Nurul Falah",
      npsn: "12345678",
      nsm: "",
      timezone: "Asia/Jakarta",
    });
    expect(madrasahMissingNsm.success).toBe(false);
    if (!madrasahMissingNsm.success) {
      expect(zodToFieldErrors(madrasahMissingNsm.error).nsm).toMatch(/NSM wajib/i);
    }

    const schoolNoNsm = registerTenantSchema.safeParse({
      institutionType: "school",
      name: "SDN 1",
      shortName: "SDN 1",
      npsn: "12345678",
      nsm: "",
      timezone: "Asia/Jakarta",
    });
    expect(schoolNoNsm.success).toBe(true);
  });

  it("menegakkan batas panjang teks dan kelengkapan profil saat update", () => {
    const tooLong = updateTenantProfileSchema.safeParse({
      institutionType: "school",
      name: "A".repeat(121),
      shortName: "SDN 1",
      npsn: "12345678",
      headName: "Kepala",
      treasurerName: "Bendahara",
      address: "B".repeat(401),
      timezone: "Asia/Jakarta",
    });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      const errs = zodToFieldErrors(tooLong.error);
      expect(errs.name).toBeDefined();
      expect(errs.address).toBeDefined();
    }
  });

  it("memvalidasi KOP (5 baris, font 8-36 pt) dan template penomoran", () => {
    const badKop = updateKopSchema.safeParse({
      logoCount: 1,
      kopLines: [
        { text: "Baris 1", fontSize: 40, bold: true, italic: false },
        { text: "", fontSize: 12, bold: false, italic: false },
        { text: "", fontSize: 12, bold: false, italic: false },
        { text: "", fontSize: 12, bold: false, italic: false },
        { text: "", fontSize: 12, bold: false, italic: false },
      ],
    });
    expect(badKop.success).toBe(false);

    expect(
      isValidNumberTemplate("422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}")
    ).toBe(true);
    expect(isValidNumberTemplate("{seq}/{unknownToken}/{year}")).toBe(false);
    expect(isValidNumberTemplate("{seq}/{year")).toBe(false);
  });
});

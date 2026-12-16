import { describe, expect, it } from "vitest";
import {
  deriveSchoolCode,
  isProfileCompleteFields,
  mapSchoolUniqueConstraintError,
} from "../register";
import { previewDocumentNumber } from "../queries";

describe("Registrasi tenant — derivasi school_code & pemetaan galat", () => {
  it("menurunkan kode sekolah dari Nama Singkat (MTs Nurul Falah -> MTsNF)", () => {
    expect(deriveSchoolCode("MTs Nurul Falah")).toBe("MTsNF");
    expect(deriveSchoolCode("SMPN 1 Bandung")).toBe("SMPN1B");
    expect(deriveSchoolCode("SDN 01 Pagi")).toBe("SDN01P");
    expect(deriveSchoolCode("madrasah aliyah negeri")).toBe("MAN");
    expect(deriveSchoolCode("A".repeat(40)).length).toBeLessThanOrEqual(20);
  });

  it("memetakan constraint unik Postgres ke fieldErrors yang tepat", () => {
    expect(mapSchoolUniqueConstraintError("schools_npsn_uk")?.field).toBe("npsn");
    expect(mapSchoolUniqueConstraintError("schools_nsm_uk")?.field).toBe("nsm");
    expect(mapSchoolUniqueConstraintError("schools_name_uk")?.field).toBe("name");
    expect(mapSchoolUniqueConstraintError("schools_short_uk")?.field).toBe("shortName");
    expect(mapSchoolUniqueConstraintError("other_constraint")).toBeNull();
  });

  it("mengevaluasi kelengkapan profil untuk Sekolah dan Madrasah", () => {
    expect(
      isProfileCompleteFields({
        institutionType: "school",
        name: "SDN 01 Contoh",
        shortName: "SDN 01",
        npsn: "12345678",
        headName: "Budi",
        treasurerName: "Siti",
        address: "Jl. Merdeka 1",
      })
    ).toBe(true);

    expect(
      isProfileCompleteFields({
        institutionType: "madrasah",
        name: "MTs Nurul Falah",
        shortName: "MTs Nurul Falah",
        npsn: "12345678",
        nsm: "",
        headName: "Budi",
        treasurerName: "Siti",
        address: "Jl. Merdeka 1",
      })
    ).toBe(false);
  });

  it("merender pratinjau contoh nomor dokumen sesuai zona waktu tenant", () => {
    const sampleDate = new Date("2026-03-10T05:00:00.000Z");
    const preview = previewDocumentNumber(
      "422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}",
      "SuratPesanan",
      "MTsNF",
      sampleDate,
      "Asia/Jakarta",
      7
    );
    expect(preview).toBe("422.7/007/SPn/MTsNF/III/2026");
  });
});

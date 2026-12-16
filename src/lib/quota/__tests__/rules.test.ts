import { describe, expect, it } from "vitest";
import { decideQuotaConsumption, validateAddonOrder } from "../rules";

describe("Aturan add-on kuota & prioritas pemakaian §12.2-12.3", () => {
  it("menegakkan min total gabungan 5, subtotal <= Rp2.000.000, status active, dan school_admin", () => {
    // 3 tunggal + 2 paket = 5 -> sah
    expect(
      validateAddonOrder({
        singleQty: 3,
        packageQty: 2,
        priceSingleIdr: 1000,
        pricePackageIdr: 1500,
        tenantStatus: "active",
        role: "school_admin",
      }).valid
    ).toBe(true);

    // < 5 kirim -> ditolak
    expect(
      validateAddonOrder({
        singleQty: 2,
        packageQty: 2,
        priceSingleIdr: 1000,
        pricePackageIdr: 1500,
        tenantStatus: "active",
        role: "school_admin",
      }).valid
    ).toBe(false);

    // Subtotal > Rp2.000.000 -> ditolak
    expect(
      validateAddonOrder({
        singleQty: 2001,
        packageQty: 0,
        priceSingleIdr: 1000,
        pricePackageIdr: 1500,
        tenantStatus: "active",
        role: "school_admin",
      }).valid
    ).toBe(false);

    // Saat trial atau expired atau school_staff -> ditolak
    expect(
      validateAddonOrder({
        singleQty: 10,
        packageQty: 0,
        priceSingleIdr: 1000,
        pricePackageIdr: 1500,
        tenantStatus: "trial",
        role: "school_admin",
      }).valid
    ).toBe(false);

    expect(
      validateAddonOrder({
        singleQty: 10,
        packageQty: 0,
        priceSingleIdr: 1000,
        pricePackageIdr: 1500,
        tenantStatus: "active",
        role: "school_staff",
      }).valid
    ).toBe(false);
  });

  it("memprioritaskan kuota paket periode berjalan lebih dulu lalu add-on, terpisah per jenis", () => {
    const withPlanQuota = decideQuotaConsumption(
      {
        tenantStatus: "active",
        featureEmailSend: true,
        featurePackagePrint: true,
        planQuotaSingle: 20,
        planQuotaPackage: 5,
        planUsedSingle: 19,
        planUsedPackage: 5,
        addonRemainingSingle: 10,
        addonRemainingPackage: 3,
      },
      "single"
    );
    expect(withPlanQuota).toEqual({ allowed: true, source: "plan" });

    // Paket kirim paket sudah habis (5/5) -> otomatis turun ke add-on paket (3 tersisa)
    const fallbackToAddon = decideQuotaConsumption(
      {
        tenantStatus: "active",
        featureEmailSend: true,
        featurePackagePrint: true,
        planQuotaSingle: 20,
        planQuotaPackage: 5,
        planUsedSingle: 0,
        planUsedPackage: 5,
        addonRemainingSingle: 0,
        addonRemainingPackage: 3,
      },
      "package"
    );
    expect(fallbackToAddon).toEqual({ allowed: true, source: "addon" });

    // Saat trial -> ditolak sama sekali
    const onTrial = decideQuotaConsumption(
      {
        tenantStatus: "trial",
        featureEmailSend: false,
        featurePackagePrint: false,
        planQuotaSingle: 0,
        planQuotaPackage: 0,
        planUsedSingle: 0,
        planUsedPackage: 0,
        addonRemainingSingle: 5,
        addonRemainingPackage: 5,
      },
      "single"
    );
    expect(onTrial.allowed).toBe(false);
  });
});

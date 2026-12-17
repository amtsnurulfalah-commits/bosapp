import { describe, expect, it } from "vitest";
import { buildWelcomeEmail } from "../templates/welcome";
import { buildUserInvitationEmail } from "../templates/user_invitation";
import {
  buildInvoicePackageEmail,
  buildInvoiceQuotaAddonEmail,
  buildInvoiceTopupEmail,
} from "../templates/invoices";
import { buildVerificationResultEmail } from "../templates/verification_result";
import { buildInvoicePdfBuffer } from "@/lib/invoices/pdf";

describe("Templat email transaksional & Invoice PDF", () => {
  it("membangun seluruh templat HTML berbahasa Indonesia dengan identitas BOSAPP", () => {
    const w = buildWelcomeEmail({
      schoolName: "MTs Nurul Falah",
      adminName: "Budi",
      trialDays: 7,
      trialPrintLimit: 3,
    });
    expect(w.subject).toContain("BOSAPP");
    expect(w.html).toContain("MTs Nurul Falah");

    const inv = buildUserInvitationEmail({
      schoolName: "MTs Nurul Falah",
      role: "school_staff",
    });
    expect(inv.html).toContain("Masuk dengan Google");
    expect(inv.html).toContain("Staf Sekolah");

    const invoiceBase = {
      invoiceNumber: "INV-MTsNF-2026-00001",
      schoolName: "MTs Nurul Falah",
      itemDescription: "Paket Bulanan",
      basePriceIdr: 150_000,
      discountAmountIdr: 0,
      saldoTopupUsedIdr: 0,
      saldoUniqueUsedIdr: 0,
      feeAmountIdr: 4_750,
      uniqueCodeIdr: 321,
      totalDueIdr: 155_071,
      paymentMethod: "transfer" as const,
      validUntil: new Date("2026-06-15T00:00:00.000Z"),
    };

    const pkgMail = buildInvoicePackageEmail(invoiceBase);
    expect(pkgMail.html).toContain("Biaya Layanan (Fee)");
    expect(pkgMail.html).toContain("INV-MTsNF-2026-00001");

    expect(buildInvoiceTopupEmail(invoiceBase).subject).toContain("Topup");
    expect(buildInvoiceQuotaAddonEmail(invoiceBase).subject).toContain("Add-On Kuota");

    const rejected = buildVerificationResultEmail({
      schoolName: "MTs Nurul Falah",
      invoiceNumber: "INV-MTsNF-2026-00001",
      approved: false,
      summaryText: "",
      rejectionReason: "Nominal transfer kurang Rp321",
    });
    expect(rejected.html).toContain("Nominal transfer kurang Rp321");

    const pdf = buildInvoicePdfBuffer({
      ...invoiceBase,
      kind: "package",
      statusLabel: "Menunggu Verifikasi",
    });
    expect(pdf.subarray(0, 8).toString("ascii")).toBe("%PDF-1.4");
  });

  it("melakukan HTML escaping dan normalisasi trailing slash pada URL email", () => {
    const inv = buildUserInvitationEmail({
      schoolName: `SDN <1> & "Maju"`,
      role: "school_admin",
      appUrl: "https://mybosapp.vercel.app///",
    });
    expect(inv.html).toContain("SDN &lt;1&gt; &amp; &quot;Maju&quot;");
    expect(inv.html).toContain('href="https://mybosapp.vercel.app/masuk"');
    expect(inv.html).not.toContain("mybosapp.vercel.app//masuk");
    expect(inv.html).toContain("Admin Sekolah");

    const w = buildWelcomeEmail({
      schoolName: "MTs <Uji>",
      adminName: `Pak "Budi"`,
      trialDays: 7,
      trialPrintLimit: 3,
      appUrl: "https://mybosapp.vercel.app/",
    });
    expect(w.html).toContain("Pak &quot;Budi&quot;");
    expect(w.html).toContain("MTs &lt;Uji&gt;");
    expect(w.html).toContain('href="https://mybosapp.vercel.app/app/dashboard"');
  });
});

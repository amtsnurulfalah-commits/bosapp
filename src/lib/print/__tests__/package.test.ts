import { describe, expect, it } from "vitest";
import type { DocumentRecord } from "@/lib/documents/queries";
import type { TenantState } from "@/lib/tenant-state";
import { assemblePrintPackage, evaluatePrintPermission } from "../package";

function makeDoc(
  partial: Partial<DocumentRecord> &
    Pick<DocumentRecord, "id" | "type" | "documentNumber" | "date" | "data">
): DocumentRecord {
  return {
    schoolId: "school-1",
    seq: 1,
    year: 2026,
    refPoId: null,
    refOfferId: null,
    refRequestId: null,
    refBaknhId: null,
    refRevisiId: null,
    refApprovalId: null,
    refInvoiceId: null,
    refHandoverId: null,
    refReceiptId: null,
    totals: { grandTotal: 0 },
    createdAt: "2026-05-01T00:00:00.000Z",
    updatedAt: "2026-05-01T00:00:00.000Z",
    ...partial,
  };
}

describe("assemblePrintPackage & evaluatePrintPermission", () => {
  it("fallback ke dokumen tunggal bila Kuitansi tidak menautkan PO", () => {
    const standaloneKw = makeDoc({
      id: "kw-solo",
      type: "Kuitansi",
      documentNumber: "422.7/001/KW/MTsNF/V/2026",
      date: "2026-05-09",
      data: {
        type: "Kuitansi",
        date: "2026-05-09",
        bookkeepingDate: "2026-05-09",
        amount: 200000,
        refPoNumberManual: "",
        vendorName: "Toko A",
        vendorLocation: "",
        vendorPic: "Ani",
        proofNo: "",
        activityCode: "",
        usage: "ATK",
      },
    });

    const pkg = assemblePrintPackage([standaloneKw], "kw-solo");
    expect(pkg.docs).toHaveLength(1);
    expect(pkg.isFallbackSingle).toBe(true);
  });

  it("menolak cetak ke-4 pada trial, menolak Cetak Paket saat trial, dan menolak saat read-only", () => {
    const trialState: TenantState = {
      schoolId: "s-1",
      status: "trial",
      endsAt: new Date("2026-06-01T00:00:00.000Z"),
      isReadOnly: false,
      forceLogoutStaff: false,
      canWriteDocuments: true,
      canPrintSingle: true,
      canPrintPackage: false,
      canSendEmail: false,
      trialPrintCount: 2,
      trialPrintLimit: 3,
      reasonMessage: null,
    };

    expect(evaluatePrintPermission(trialState, "single").allowed).toBe(true);
    expect(evaluatePrintPermission(trialState, "package").allowed).toBe(false);

    const trialExhausted: TenantState = {
      ...trialState,
      trialPrintCount: 3,
      canPrintSingle: false,
    };
    const fourthPrint = evaluatePrintPermission(trialExhausted, "single");
    expect(fourthPrint.allowed).toBe(false);
    expect(fourthPrint.reason).toMatch(/3 kali/i);

    const expiredState: TenantState = {
      ...trialState,
      status: "expired",
      isReadOnly: true,
      forceLogoutStaff: true,
      canWriteDocuments: false,
      canPrintSingle: false,
    };
    expect(evaluatePrintPermission(expiredState, "single").allowed).toBe(false);
  });
});

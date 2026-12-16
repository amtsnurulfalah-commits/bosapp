import { describe, expect, it } from "vitest";
import type { DocumentRecord } from "@/lib/documents/queries";
import type { PrintSchoolProfile } from "@/components/print/KopHeader";
import {
  renderDocumentToPdfBuffer,
  renderDocumentToPrintHtml,
  renderPackageToPrintHtml,
} from "../pdf";

const SCHOOL: PrintSchoolProfile = {
  institutionType: "madrasah",
  name: "MTs Nurul Falah",
  shortName: "MTs Nurul Falah",
  npsn: "12345678",
  nsm: "121232010001",
  headName: "Drs. Ahmad",
  treasurerName: "Siti Aminah",
  address: "Jl. Pendidikan No. 1",
  timezone: "Asia/Jakarta",
  kopLines: [],
  logoCount: 1,
};

const OFFER_DOC: DocumentRecord = {
  id: "offer-1",
  schoolId: "s-1",
  type: "SuratPenawaran",
  documentNumber: "001/SP/V/2026",
  seq: 1,
  year: 2026,
  date: "2026-05-02",
  refPoId: null,
  refOfferId: null,
  refRequestId: null,
  refBaknhId: null,
  refRevisiId: null,
  refApprovalId: null,
  refInvoiceId: null,
  refHandoverId: null,
  refReceiptId: null,
  totals: { grandTotal: 500000 },
  createdAt: "2026-05-02T00:00:00.000Z",
  updatedAt: "2026-05-02T00:00:00.000Z",
  data: {
    type: "SuratPenawaran",
    date: "2026-05-02",
    supplierName: "CV Maju Jaya",
    supplierAddress: "Jl. Raya 10",
    supplierPic: "Budi",
    refPoNumberManual: "",
    items: [{ name: "Kertas A4", spec: "80 gsm", qty: 10, unit: "rim", unitPrice: 50000 }],
  },
};

const STT_DOC: DocumentRecord = {
  ...OFFER_DOC,
  id: "stt-1",
  type: "SuratTandaTerima",
  documentNumber: "422.7/001/STT/MTsNF/V/2026",
  totals: { grandTotal: 500000, totalPph21: 0 },
  data: {
    type: "SuratTandaTerima",
    date: "2026-05-10",
    activityName: "Workshop BOS",
    activityMonth: "Mei 2026",
    refReceiptNumberManual: "",
    items: [
      { name: "Budi", position: "Narasumber", detail: "Honor", pph21: 0, received: 500000 },
    ],
  },
};

describe("Server HTML & PDF render dari komponen DocumentPrint bersama", () => {
  it("merender surat vendor dengan kelas vendor-serif dan CSS F4", async () => {
    const html = await renderDocumentToPrintHtml(OFFER_DOC, SCHOOL);
    expect(html).toContain("215mm 330mm");
    expect(html).toContain("vendor-serif");
    expect(html).toContain("001/SP/V/2026");
    expect(html).toContain("SURAT PENAWARAN HARGA");
  });

  it("merender Surat Tanda Terima dengan kelas lanskap doc-SuratTandaTerima", async () => {
    const html = await renderDocumentToPrintHtml(STT_DOC, SCHOOL);
    expect(html).toContain("stt-landscape");
    expect(html).toContain("doc-SuratTandaTerima");
    expect(html).toContain("DAFTAR TANDA TERIMA");
  });

  it("merender paket dokumen dengan wadah .print-package dan menghasilkan buffer PDF valid", async () => {
    const pkgHtml = await renderPackageToPrintHtml([OFFER_DOC, STT_DOC], SCHOOL);
    expect(pkgHtml).toContain("print-package");
    expect(pkgHtml).toContain("001/SP/V/2026");
    expect(pkgHtml).toContain("422.7/001/STT/MTsNF/V/2026");

    const pdfBuf = await renderDocumentToPdfBuffer(OFFER_DOC, SCHOOL);
    expect(pdfBuf.subarray(0, 8).toString("ascii")).toBe("%PDF-1.4");
    expect(pdfBuf.toString("ascii")).toContain("%%EOF");
  });
});

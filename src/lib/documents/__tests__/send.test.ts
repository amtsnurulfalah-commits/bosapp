import { describe, expect, it } from "vitest";
import { sendDocumentEmailSchema } from "../send-schema";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Validasi kirim dokumen via email (maks 2 penerima) §13", () => {
  it("menerima 1 atau 2 penerima valid dan menolak >2 atau 0 penerima", () => {
    expect(
      sendDocumentEmailSchema.safeParse({
        documentId: VALID_UUID,
        kind: "single",
        recipients: ["bendahara@sekolah.sch.id"],
      }).success
    ).toBe(true);

    expect(
      sendDocumentEmailSchema.safeParse({
        documentId: VALID_UUID,
        kind: "package",
        recipients: ["bendahara@sekolah.sch.id", "kepala@sekolah.sch.id"],
      }).success
    ).toBe(true);

    expect(
      sendDocumentEmailSchema.safeParse({
        documentId: VALID_UUID,
        kind: "single",
        recipients: [],
      }).success
    ).toBe(false);

    expect(
      sendDocumentEmailSchema.safeParse({
        documentId: VALID_UUID,
        kind: "single",
        recipients: ["a@x.id", "b@x.id", "c@x.id"],
      }).success
    ).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { isExactVerificationAmount } from "../verify";

describe("Verifikasi pembayaran — kecocokan nominal persis §11.9", () => {
  it("hanya menyetujui apabila nominal diterima sama persis dengan total tagihan", () => {
    expect(isExactVerificationAmount(154_872, 154_872)).toBe(true);
    expect(isExactVerificationAmount(154_872, 154_871)).toBe(false);
    expect(isExactVerificationAmount(154_872, 154_873)).toBe(false);
    expect(isExactVerificationAmount(0, 0)).toBe(true);
  });
});

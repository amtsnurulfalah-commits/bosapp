import { describe, expect, it } from "vitest";
import {
  formatGmailUserError,
  GmailApiError,
  parseGmailOAuthError,
} from "../gmail";

describe("Penanganan error Gmail API OAuth", () => {
  it("mengenali invalid_grant dan menghasilkan pesan ramah tanpa membocorkan JSON mentah", () => {
    const err = parseGmailOAuthError(
      400,
      JSON.stringify({
        error: "invalid_grant",
        error_description: "Token has been expired or revoked.",
      })
    );
    expect(err).toBeInstanceOf(GmailApiError);
    expect(err.code).toBe("INVALID_GRANT");
    expect(err.userMessage).toMatch(/GMAIL_REFRESH_TOKEN/i);
    expect(err.userMessage).not.toContain("{");
    expect(err.message).toContain("invalid_grant");
    expect(formatGmailUserError(err, "fallback")).toBe(err.userMessage);
  });

  it("mengenali invalid_client dan fallback aman untuk error umum", () => {
    const cfgErr = parseGmailOAuthError(
      401,
      JSON.stringify({ error: "invalid_client" })
    );
    expect(cfgErr.code).toBe("AUTH_CONFIG");
    expect(cfgErr.userMessage).toMatch(/Konfigurasi OAuth Gmail API/i);

    expect(formatGmailUserError(new Error("raw error"), "Pesan aman")).toBe(
      "Pesan aman"
    );
  });
});

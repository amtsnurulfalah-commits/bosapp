import { describe, expect, it } from "vitest";
import { checkAccountLimit } from "../invitations";

describe("Batas akun paket tenant (account_limit)", () => {
  it("menolak undangan baru pada paket 1 akun yang sudah terisi admin", () => {
    const res = checkAccountLimit({
      activeMembers: 1,
      disabledMembers: 0,
      pendingInvitations: 0,
      accountLimit: 1,
    });
    expect(res.allowed).toBe(false);
    expect(res.usedSlots).toBe(1);
    expect(res.remainingSlots).toBe(0);
  });

  it("tetap menghitung akun nonaktif terhadap batas (nonaktif tidak membebaskan slot)", () => {
    const res = checkAccountLimit({
      activeMembers: 1,
      disabledMembers: 2,
      pendingInvitations: 0,
      accountLimit: 3,
    });
    expect(res.allowed).toBe(false);
    expect(res.usedSlots).toBe(3);
  });

  it("menghitung undangan pending dan membebaskan slot saat undangan dibatalkan", () => {
    const full = checkAccountLimit({
      activeMembers: 1,
      disabledMembers: 0,
      pendingInvitations: 2,
      accountLimit: 3,
    });
    expect(full.allowed).toBe(false);

    // Setelah 1 undangan dibatalkan -> pendingInvitations berkurang 1
    const afterCancel = checkAccountLimit({
      activeMembers: 1,
      disabledMembers: 0,
      pendingInvitations: 1,
      accountLimit: 3,
    });
    expect(afterCancel.allowed).toBe(true);
    expect(afterCancel.remainingSlots).toBe(1);
  });
});

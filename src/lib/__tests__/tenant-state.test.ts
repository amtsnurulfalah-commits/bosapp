import { describe, expect, it } from "vitest";
import {
  resolveTenantState,
  type TenantStateRecord,
  type TenantStateRepository,
} from "../tenant-state";

const NOW = new Date("2026-06-15T10:00:00.000Z");
const FUTURE = new Date("2026-07-15T10:00:00.000Z");
const PAST = new Date("2026-06-01T10:00:00.000Z");

function makeRepo(record: TenantStateRecord | null): TenantStateRepository {
  return {
    async findBySchoolId() {
      return record;
    },
  };
}

describe("resolveTenantState — prioritas §10.3", () => {
  it("memprioritaskan suspended di atas langganan aktif dan trial", async () => {
    const state = await resolveTenantState("school-1", {
      now: NOW,
      repo: makeRepo({
        schoolId: "school-1",
        schoolStatus: "suspended",
        trialEndsAt: FUTURE,
        trialPrintCount: 0,
        trialPrintLimit: 3,
        activeSubscription: {
          id: "sub-1",
          status: "active",
          source: "payment",
          periodEnd: FUTURE,
          featurePackagePrint: true,
          featureEmailSend: true,
        },
      }),
    });

    expect(state?.status).toBe("suspended");
    expect(state?.isReadOnly).toBe(true);
    expect(state?.forceLogoutStaff).toBe(true);
    expect(state?.canWriteDocuments).toBe(false);
    expect(state?.canPrintSingle).toBe(false);
  });

  it("memprioritaskan langganan aktif berbayar di atas trial", async () => {
    const state = await resolveTenantState("school-2", {
      now: NOW,
      repo: makeRepo({
        schoolId: "school-2",
        schoolStatus: "active",
        trialEndsAt: FUTURE,
        trialPrintCount: 3,
        trialPrintLimit: 3,
        activeSubscription: {
          id: "sub-2",
          status: "active",
          source: "payment",
          periodEnd: FUTURE,
          featurePackagePrint: true,
          featureEmailSend: false,
        },
      }),
    });

    expect(state?.status).toBe("active");
    expect(state?.isReadOnly).toBe(false);
    expect(state?.forceLogoutStaff).toBe(false);
    expect(state?.canWriteDocuments).toBe(true);
    expect(state?.canPrintSingle).toBe(true);
    expect(state?.canPrintPackage).toBe(true);
    expect(state?.canSendEmail).toBe(false);
  });

  it("mengembalikan status trial dengan batas cetak 3 dan tanpa Cetak Paket/Email", async () => {
    const trialOk = await resolveTenantState("school-3", {
      now: NOW,
      repo: makeRepo({
        schoolId: "school-3",
        schoolStatus: "trial",
        trialEndsAt: FUTURE,
        trialPrintCount: 2,
        trialPrintLimit: 3,
        activeSubscription: {
          id: "sub-trial",
          status: "trial",
          source: "trial",
          periodEnd: FUTURE,
          featurePackagePrint: false,
          featureEmailSend: false,
        },
      }),
    });

    expect(trialOk?.status).toBe("trial");
    expect(trialOk?.isReadOnly).toBe(false);
    expect(trialOk?.canPrintSingle).toBe(true);
    expect(trialOk?.canPrintPackage).toBe(false);
    expect(trialOk?.canSendEmail).toBe(false);

    const trialMaxed = await resolveTenantState("school-3", {
      now: NOW,
      repo: makeRepo({
        schoolId: "school-3",
        schoolStatus: "trial",
        trialEndsAt: FUTURE,
        trialPrintCount: 3,
        trialPrintLimit: 3,
        activeSubscription: null,
      }),
    });

    expect(trialMaxed?.status).toBe("trial");
    expect(trialMaxed?.canPrintSingle).toBe(false);
  });

  it("mengembalikan status expired (read-only & paksa keluar staff) bila trial/paket habis", async () => {
    const state = await resolveTenantState("school-4", {
      now: NOW,
      repo: makeRepo({
        schoolId: "school-4",
        schoolStatus: "trial",
        trialEndsAt: PAST,
        trialPrintCount: 1,
        trialPrintLimit: 3,
        activeSubscription: {
          id: "sub-old",
          status: "active",
          source: "payment",
          periodEnd: PAST,
          featurePackagePrint: true,
          featureEmailSend: true,
        },
      }),
    });

    expect(state?.status).toBe("expired");
    expect(state?.isReadOnly).toBe(true);
    expect(state?.forceLogoutStaff).toBe(true);
    expect(state?.canWriteDocuments).toBe(false);
  });
});

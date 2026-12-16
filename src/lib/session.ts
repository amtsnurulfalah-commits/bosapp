import { cache } from "react";
import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isSuperAdminEmail } from "./auth";
import { CACHE_TAGS } from "./cache-tags";
import { hasDatabaseUrl } from "./db/pool";
import { platformQuery } from "./db/platform";
import {
  computeTenantState,
  resolveTenantState,
  type TenantState,
  type TenantStateRecord,
} from "./tenant-state";
import { resolvePostLoginMembership } from "./users/on-login";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export interface SessionInfo {
  user: AuthenticatedUser;
  expiresAtIso: string;
}

export interface TenantSessionContext extends SessionInfo {
  role: "school_admin" | "school_staff";
  schoolId: string;
  schoolName: string;
  timezone: string;
  tenantState: TenantState | null;
}

export interface SuperAdminSessionContext extends SessionInfo {
  role: "super_admin";
}

interface SerializedTenantRecord {
  schoolId: string;
  schoolStatus: "trial" | "active" | "expired" | "suspended";
  trialEndsAtIso: string | null;
  trialPrintCount: number;
  trialPrintLimit: number;
  activeSubscription: {
    id: string;
    status: "trial" | "active" | "expired" | "cancelled";
    source: "trial" | "payment" | "manual_adjustment";
    periodEndIso: string;
    featurePackagePrint: boolean;
    featureEmailSend: boolean;
  } | null;
}

type CachedTenantSnapshot =
  | { kind: "super_admin" }
  | { kind: "disabled" }
  | { kind: "unassigned" }
  | {
      kind: "member";
      role: "school_admin" | "school_staff";
      schoolId: string;
      schoolName: string;
      timezone: string;
      tenantRecord: SerializedTenantRecord;
    };

function deserializeTenantRecord(raw: SerializedTenantRecord): TenantStateRecord {
  return {
    schoolId: raw.schoolId,
    schoolStatus: raw.schoolStatus,
    trialEndsAt: raw.trialEndsAtIso ? new Date(raw.trialEndsAtIso) : null,
    trialPrintCount: raw.trialPrintCount,
    trialPrintLimit: raw.trialPrintLimit,
    activeSubscription: raw.activeSubscription
      ? {
          id: raw.activeSubscription.id,
          status: raw.activeSubscription.status,
          source: raw.activeSubscription.source,
          periodEnd: new Date(raw.activeSubscription.periodEndIso),
          featurePackagePrint: raw.activeSubscription.featurePackagePrint,
          featureEmailSend: raw.activeSubscription.featureEmailSend,
        }
      : null,
  };
}

async function queryIsPlatformAdmin(userId: string): Promise<boolean> {
  const { rows } = await platformQuery<{ user_id: string }>(
    ["platform_admins"],
    `select user_id from platform_admins where user_id = $1 limit 1`,
    [userId]
  );
  return rows.length > 0;
}

const getCachedIsPlatformAdmin = unstable_cache(
  async (userId: string) => queryIsPlatformAdmin(userId),
  ["session-is-platform-admin"],
  { revalidate: 60, tags: [CACHE_TAGS.tenantSession] }
);

/**
 * Mengambil status platform_admins + memberships + schools + subscriptions + plans
 * dalam SATU query tunggal tanpa transaksi BEGIN/COMMIT.
 */
async function queryTenantSnapshot(userId: string): Promise<CachedTenantSnapshot> {
  const { rows } = await platformQuery<{
    is_admin: boolean;
    school_id: string | null;
    role: "school_admin" | "school_staff" | null;
    member_status: "active" | "disabled" | null;
    school_name: string | null;
    timezone: string | null;
    school_status: "trial" | "active" | "expired" | "suspended" | null;
    trial_ends_at: Date | null;
    trial_print_count: number | null;
    sub_id: string | null;
    sub_status: "trial" | "active" | "expired" | "cancelled" | null;
    sub_source: "trial" | "payment" | "manual_adjustment" | null;
    sub_period_end: Date | null;
    feature_package_print: boolean | null;
    feature_email_send: boolean | null;
    trial_print_limit: number | null;
  }>(
    ["platform_admins", "memberships", "schools", "subscriptions", "plans"],
    `select
       exists(select 1 from platform_admins pa where pa.user_id = $1) as is_admin,
       m.school_id,
       m.role,
       m.status as member_status,
       s.name as school_name,
       s.timezone,
       s.status as school_status,
       s.trial_ends_at,
       s.trial_print_count,
       sub.id as sub_id,
       sub.status as sub_status,
       sub.source as sub_source,
       sub.period_end as sub_period_end,
       p.feature_package_print,
       p.feature_email_send,
       p.trial_print_limit
     from (select 1) as _dummy
     left join memberships m on m.user_id = $1
     left join schools s on s.id = m.school_id
     left join subscriptions sub on sub.id = s.active_subscription_id
     left join plans p on p.id = sub.plan_id
     limit 1`,
    [userId]
  );

  const row = rows[0];
  if (!row) {
    return { kind: "unassigned" };
  }
  if (row.is_admin) {
    return { kind: "super_admin" };
  }
  if (!row.school_id || !row.role || !row.member_status || !row.school_status) {
    return { kind: "unassigned" };
  }
  if (row.member_status === "disabled") {
    return { kind: "disabled" };
  }

  return {
    kind: "member",
    role: row.role,
    schoolId: row.school_id,
    schoolName: row.school_name ?? "",
    timezone: row.timezone || "Asia/Jakarta",
    tenantRecord: {
      schoolId: row.school_id,
      schoolStatus: row.school_status,
      trialEndsAtIso: row.trial_ends_at ? new Date(row.trial_ends_at).toISOString() : null,
      trialPrintCount: row.trial_print_count ?? 0,
      trialPrintLimit: row.trial_print_limit ?? 3,
      activeSubscription:
        row.sub_id && row.sub_status && row.sub_source && row.sub_period_end
          ? {
              id: row.sub_id,
              status: row.sub_status,
              source: row.sub_source,
              periodEndIso: new Date(row.sub_period_end).toISOString(),
              featurePackagePrint: Boolean(row.feature_package_print),
              featureEmailSend: Boolean(row.feature_email_send),
            }
          : null,
    },
  };
}

const getCachedTenantSnapshot = unstable_cache(
  async (userId: string) => queryTenantSnapshot(userId),
  ["session-tenant-snapshot"],
  { revalidate: 45, tags: [CACHE_TAGS.tenantSession] }
);

export const getServerSession = cache(async (): Promise<SessionInfo | null> => {
  if (!hasDatabaseUrl()) {
    return null;
  }

  try {
    const hdrs = await headers();
    const result = await auth.api.getSession({ headers: hdrs });
    if (!result?.session || !result?.user) {
      return null;
    }

    const expiresAt = new Date(result.session.expiresAt);
    if (expiresAt.getTime() <= Date.now()) {
      return null;
    }

    return {
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        image: result.user.image ?? null,
      },
      expiresAtIso: expiresAt.toISOString(),
    };
  } catch {
    return null;
  }
});

export const checkIsSuperAdmin = cache(
  async (userId: string, email: string): Promise<boolean> => {
    if (isSuperAdminEmail(email)) {
      return true;
    }
    if (!hasDatabaseUrl()) {
      return false;
    }

    try {
      return await getCachedIsPlatformAdmin(userId);
    } catch {
      return false;
    }
  }
);

export const requireSuperAdmin = cache(async (): Promise<SuperAdminSessionContext> => {
  const session = await getServerSession();
  if (!session) {
    redirect("/masuk?reason=auth");
  }

  const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
  if (!isAdmin) {
    redirect("/app/dashboard");
  }

  return {
    ...session,
    role: "super_admin",
  };
});

export const requireTenantSession = cache(async (): Promise<TenantSessionContext> => {
  const session = await getServerSession();
  if (!session) {
    redirect("/masuk?reason=auth");
  }

  if (isSuperAdminEmail(session.user.email)) {
    redirect("/admin");
  }

  const snapshot = await getCachedTenantSnapshot(session.user.id);

  if (snapshot.kind === "super_admin") {
    redirect("/admin");
  }
  if (snapshot.kind === "disabled") {
    redirect("/masuk?reason=disabled");
  }

  if (snapshot.kind === "unassigned") {
    // Fallback langsung ke resolver live agar undangan pending langsung diterima saat login pertama
    const resolution = await resolvePostLoginMembership(
      session.user.id,
      session.user.email
    );
    if (resolution.kind === "super_admin") {
      redirect("/admin");
    }
    if (resolution.kind === "disabled") {
      redirect("/masuk?reason=disabled");
    }
    if (resolution.kind === "unassigned") {
      redirect("/bergabung");
    }

    const { membership } = resolution;
    const tenantState = await resolveTenantState(membership.schoolId);
    if (tenantState?.forceLogoutStaff && membership.role === "school_staff") {
      redirect("/masuk?reason=tenant_inactive");
    }

    return {
      ...session,
      role: membership.role,
      schoolId: membership.schoolId,
      schoolName: membership.schoolName,
      timezone: membership.timezone,
      tenantState,
    };
  }

  const tenantState = computeTenantState(
    deserializeTenantRecord(snapshot.tenantRecord),
    new Date()
  );

  if (tenantState.forceLogoutStaff && snapshot.role === "school_staff") {
    redirect("/masuk?reason=tenant_inactive");
  }

  return {
    ...session,
    role: snapshot.role,
    schoolId: snapshot.schoolId,
    schoolName: snapshot.schoolName,
    timezone: snapshot.timezone,
    tenantState,
  };
});

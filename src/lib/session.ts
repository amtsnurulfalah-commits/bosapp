import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isSuperAdminEmail } from "./auth";
import { hasDatabaseUrl } from "./db/pool";
import { withPlatformTx } from "./db/platform";
import { resolveTenantState, type TenantState } from "./tenant-state";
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

export async function getServerSession(): Promise<SessionInfo | null> {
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
}

export async function checkIsSuperAdmin(userId: string, email: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    return isSuperAdminEmail(email);
  }

  try {
    const found = await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{ user_id: string }>(
        ["platform_admins"],
        `select user_id from platform_admins where user_id = $1 limit 1`,
        [userId]
      );
      return rows.length > 0;
    });
    return found || isSuperAdminEmail(email);
  } catch {
    return isSuperAdminEmail(email);
  }
}

export async function requireSuperAdmin(): Promise<SuperAdminSessionContext> {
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
}

export async function requireTenantSession(): Promise<TenantSessionContext> {
  const session = await getServerSession();
  if (!session) {
    redirect("/masuk?reason=auth");
  }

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

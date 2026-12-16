import { isSuperAdminEmail } from "@/lib/auth";
import { CACHE_TAGS, safeRevalidateTag } from "@/lib/cache-tags";
import { withPlatformTx } from "@/lib/db/platform";
import { DISABLED_ACCOUNT_MESSAGE } from "./membership";

export interface ActiveMembershipInfo {
  schoolId: string;
  role: "school_admin" | "school_staff";
  schoolName: string;
  timezone: string;
  joinedViaInvitation: boolean;
}

export type PostLoginResolution =
  | { kind: "super_admin" }
  | { kind: "member"; membership: ActiveMembershipInfo }
  | { kind: "disabled"; message: string }
  | { kind: "unassigned" };

/**
 * Resolusi keanggotaan pengguna setelah masuk dengan Google [B6][A3][A4]:
 * 1. Email `SUPER_ADMIN_EMAILS` / `platform_admins` -> area `/admin` (tidak pernah bergabung tenant).
 * 2. Sudah punya `memberships` -> bila `disabled`, tolak dengan pesan §3.3; bila `active`, masuk tenant.
 * 3. Ada undangan `pending` cocok email -> otomatis buat `memberships` berperan sesuai undangan & tandai `used`.
 * 4. Tanpa undangan & tanpa tenant -> `/bergabung`.
 */
export async function resolvePostLoginMembership(
  userId: string,
  email: string
): Promise<PostLoginResolution> {
  if (isSuperAdminEmail(email)) {
    return { kind: "super_admin" };
  }

  return withPlatformTx(async (tx) => {
    const { rows: adminRows } = await tx.query<{ user_id: string }>(
      ["platform_admins"],
      `select user_id from platform_admins where user_id = $1 limit 1`,
      [userId]
    );
    if (adminRows.length > 0) {
      return { kind: "super_admin" };
    }

    const { rows: memRows } = await tx.query<{
      school_id: string;
      role: "school_admin" | "school_staff";
      status: "active" | "disabled";
      school_name: string;
      timezone: string;
    }>(
      ["memberships", "schools"],
      `select m.school_id, m.role, m.status, s.name as school_name, s.timezone
       from memberships m
       join schools s on s.id = m.school_id
       where m.user_id = $1
       limit 1`,
      [userId]
    );

    if (memRows[0]) {
      const m = memRows[0];
      if (m.status === "disabled") {
        return { kind: "disabled", message: DISABLED_ACCOUNT_MESSAGE };
      }
      return {
        kind: "member",
        membership: {
          schoolId: m.school_id,
          role: m.role,
          schoolName: m.school_name,
          timezone: m.timezone || "Asia/Jakarta",
          joinedViaInvitation: false,
        },
      };
    }

    // Cari undangan pending yang cocok dengan email Google pengguna
    const { rows: invRows } = await tx.query<{
      id: string;
      school_id: string;
      role: "school_admin" | "school_staff";
      school_name: string;
      timezone: string;
    }>(
      ["invitations", "schools"],
      `select i.id, i.school_id, i.role, s.name as school_name, s.timezone
       from invitations i
       join schools s on s.id = i.school_id
       where lower(i.email) = lower($1)
         and i.status = 'pending'
       order by i.created_at asc
       limit 1`,
      [email]
    );

    const inv = invRows[0];
    if (!inv) {
      return { kind: "unassigned" };
    }

    // Buat keanggotaan & tandai undangan `used` dalam transaksi yang sama
    await tx.query(
      ["memberships"],
      `insert into memberships (user_id, school_id, role, status)
       values ($1, $2, $3, 'active')`,
      [userId, inv.school_id, inv.role]
    );

    await tx.query(
      ["invitations"],
      `update invitations
       set status = 'used', accepted_at = now()
       where id = $1`,
      [inv.id]
    );

    safeRevalidateTag(CACHE_TAGS.tenantSession);

    return {
      kind: "member",
      membership: {
        schoolId: inv.school_id,
        role: inv.role,
        schoolName: inv.school_name,
        timezone: inv.timezone || "Asia/Jakarta",
        joinedViaInvitation: true,
      },
    };
  });
}

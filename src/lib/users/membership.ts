import { withTenantTx } from "@/lib/db/tenant";
import { toggleMemberStatusSchema } from "@/lib/zod/users";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

export const DISABLED_ACCOUNT_MESSAGE = "Akun Anda dinonaktifkan oleh admin sekolah";

/**
 * Mengaktifkan atau menonaktifkan akun `school_staff` oleh `school_admin` [A4].
 * Catatan: menonaktifkan akun tidak membebaskan slot batas paket.
 */
export async function setMemberStatus(
  adminUserId: string,
  schoolId: string,
  memberId: string,
  status: "active" | "disabled"
): Promise<ActionResult<{ memberId: string; status: "active" | "disabled" }>> {
  const parsed = toggleMemberStatusSchema.safeParse({ memberId, status });
  if (!parsed.success) {
    return errResult("VALIDATION", "Permintaan perubahan status anggota tidak valid.");
  }

  return withTenantTx(adminUserId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      user_id: string;
      role: "school_admin" | "school_staff";
    }>(
      `select id, user_id, role
       from memberships
       where id = $1 and school_id = $2
       limit 1`,
      [parsed.data.memberId, schoolId]
    );

    const target = rows[0];
    if (!target) {
      return errResult("NOT_FOUND", "Anggota tidak ditemukan.");
    }
    if (target.user_id === adminUserId) {
      return errResult("FORBIDDEN", "Anda tidak dapat menonaktifkan akun Anda sendiri.");
    }
    if (target.role !== "school_staff") {
      return errResult(
        "FORBIDDEN",
        "Hanya akun Staf Sekolah yang dapat dinonaktifkan atau diaktifkan kembali."
      );
    }

    await client.query(
      `update memberships set status = $1 where id = $2 and school_id = $3`,
      [parsed.data.status, target.id, schoolId]
    );

    return okResult({ memberId: target.id, status: parsed.data.status });
  });
}

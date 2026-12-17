import { assertNotPlatformEmailForTenant } from "@/lib/auth";
import { withPlatformTx } from "@/lib/db/platform";
import { withTenantTx } from "@/lib/db/tenant";
import { sendLoggedEmail } from "@/lib/email/send";
import { buildUserInvitationEmail } from "@/lib/email/templates/user_invitation";
import {
  cancelInvitationSchema,
  inviteUserSchema,
  type InviteUserInput,
} from "@/lib/zod/users";
import { zodToFieldErrors } from "@/lib/zod/tenant";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

export const INVITATION_RESEND_COOLDOWN_SECONDS = 60;

export interface AccountLimitCheck {
  allowed: boolean;
  usedSlots: number;
  accountLimit: number;
  remainingSlots: number;
  message?: string;
}

/**
 * Penghitungan batas akun paket [A4]:
 * akun aktif + akun nonaktif yang sudah bergabung + undangan pending <= batas paket.
 * Menonaktifkan akun TIDAK membebaskan slot; membatalkan undangan pending MEMBEBASKAN slot.
 */
export function checkAccountLimit(params: {
  activeMembers: number;
  disabledMembers: number;
  pendingInvitations: number;
  accountLimit: number;
}): AccountLimitCheck {
  const usedSlots =
    params.activeMembers + params.disabledMembers + params.pendingInvitations;
  const remainingSlots = Math.max(0, params.accountLimit - usedSlots);
  const allowed = usedSlots + 1 <= params.accountLimit;

  return {
    allowed,
    usedSlots,
    accountLimit: params.accountLimit,
    remainingSlots,
    message: allowed
      ? undefined
      : `Batas akun paket (${params.accountLimit} akun) telah tercapai (${usedSlots}/${params.accountLimit} slot terpakai). Batalkan undangan menggantung atau tingkatkan paket di Langgananku.`,
  };
}

export interface SchoolAccountUsage {
  activeMembers: number;
  disabledMembers: number;
  pendingInvitations: number;
  accountLimit: number;
  usedSlots: number;
  remainingSlots: number;
}

export async function getSchoolAccountUsage(schoolId: string): Promise<SchoolAccountUsage> {
  return withPlatformTx(async (tx) => {
    const { rows: limitRows } = await tx.query<{ account_limit: number | null }>(
      ["schools", "subscriptions", "plans"],
      `select p.account_limit
       from schools s
       left join subscriptions sub on sub.id = s.active_subscription_id
       left join plans p on p.id = sub.plan_id
       where s.id = $1
       limit 1`,
      [schoolId]
    );
    const accountLimit = limitRows[0]?.account_limit ?? 1;

    const { rows: memRows } = await tx.query<{ active: string; disabled: string }>(
      ["memberships"],
      `select
         count(*) filter (where status = 'active')::text as active,
         count(*) filter (where status = 'disabled')::text as disabled
       from memberships
       where school_id = $1`,
      [schoolId]
    );

    const { rows: invRows } = await tx.query<{ pending: string }>(
      ["invitations"],
      `select count(*)::text as pending
       from invitations
       where school_id = $1 and status = 'pending'`,
      [schoolId]
    );

    const activeMembers = Number(memRows[0]?.active ?? 0);
    const disabledMembers = Number(memRows[0]?.disabled ?? 0);
    const pendingInvitations = Number(invRows[0]?.pending ?? 0);
    const usedSlots = activeMembers + disabledMembers + pendingInvitations;

    return {
      activeMembers,
      disabledMembers,
      pendingInvitations,
      accountLimit,
      usedSlots,
      remainingSlots: Math.max(0, accountLimit - usedSlots),
    };
  });
}

export interface CreateInvitationResult {
  invitationId: string;
  email: string;
  role: "school_admin" | "school_staff";
  emailSent: boolean;
  emailError?: string;
}

export async function createInvitation(
  adminUserId: string,
  schoolId: string,
  rawInput: InviteUserInput
): Promise<ActionResult<CreateInvitationResult>> {
  const parsed = inviteUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errResult(
      "VALIDATION",
      "Periksa kembali data undangan.",
      zodToFieldErrors(parsed.error)
    );
  }

  const { email, role } = parsed.data;

  try {
    assertNotPlatformEmailForTenant(email);
  } catch (err) {
    return errResult(
      "VALIDATION",
      err instanceof Error ? err.message : "Email platform tidak boleh diundang.",
      { email: "Email area platform (Super Admin) tidak boleh diundang ke tenant." }
    );
  }

  const usage = await getSchoolAccountUsage(schoolId);
  const limitCheck = checkAccountLimit(usage);
  if (!limitCheck.allowed) {
    return errResult("FORBIDDEN", limitCheck.message || "Batas akun paket telah tercapai.");
  }

  // Pastikan email belum menjadi anggota tenant mana pun
  const alreadyMember = await withPlatformTx(async (tx) => {
    const { rows } = await tx.query<{ user_id: string }>(
      ["memberships"],
      `select m.user_id
       from memberships m
       join "user" u on u.id = m.user_id
       where lower(u.email) = lower($1)
       limit 1`,
      [email]
    );
    return rows.length > 0;
  });

  if (alreadyMember) {
    return errResult(
      "VALIDATION",
      "Email ini sudah tergabung di sebuah satuan pendidikan.",
      { email: "Satu email Google hanya boleh terikat pada satu sekolah/madrasah." }
    );
  }

  try {
    const invitationId = await withTenantTx(adminUserId, async (client) => {
      const { rows } = await client.query<{ id: string }>(
        `insert into invitations (school_id, email, role, status, created_by)
         values ($1, $2, $3, 'pending', $4)
         returning id`,
        [schoolId, email, role, adminUserId]
      );
      return rows[0].id;
    });

    const schoolName = await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{ name: string }>(
        ["schools"],
        `select name from schools where id = $1 limit 1`,
        [schoolId]
      );
      return rows[0]?.name || "Sekolah Anda";
    });

    const normalizedEmail = email.trim().toLowerCase();
    const mail = buildUserInvitationEmail({ schoolName, role });
    const sendRes = await sendLoggedEmail({
      schoolId,
      kind: "user_invitation",
      recipients: [normalizedEmail],
      subject: mail.subject,
      html: mail.html,
    });

    return okResult({
      invitationId,
      email,
      role,
      emailSent: sendRes.sent,
      emailError: sendRes.errorMessage,
    });
  } catch (err) {
    const e = err as { code?: string; message?: string };
    if (e.code === "23505") {
      return errResult(
        "VALIDATION",
        "Undangan untuk email ini masih berstatus menunggu.",
        { email: "Sudah ada undangan aktif untuk email tersebut." }
      );
    }
    return errResult("UNKNOWN", e.message || "Gagal membuat undangan.");
  }
}

export async function cancelInvitation(
  adminUserId: string,
  schoolId: string,
  invitationId: string
): Promise<ActionResult<{ cancelled: true }>> {
  const parsed = cancelInvitationSchema.safeParse({ invitationId });
  if (!parsed.success) {
    return errResult("VALIDATION", "ID undangan tidak valid.");
  }

  const updated = await withTenantTx(adminUserId, async (client) => {
    const { rowCount } = await client.query(
      `update invitations
       set status = 'cancelled'
       where id = $1 and school_id = $2 and status = 'pending'`,
      [parsed.data.invitationId, schoolId]
    );
    return rowCount ?? 0;
  });

  if (updated === 0) {
    return errResult("NOT_FOUND", "Undangan tidak ditemukan atau sudah tidak menggantung.");
  }

  return okResult({ cancelled: true });
}

export async function resendInvitationEmail(
  adminUserId: string,
  schoolId: string,
  invitationId: string
): Promise<ActionResult<{ email: string; emailSent: boolean; emailError?: string }>> {
  const parsed = cancelInvitationSchema.safeParse({ invitationId });
  if (!parsed.success) {
    return errResult("VALIDATION", "ID undangan tidak valid.");
  }

  const invitation = await withTenantTx(adminUserId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      email: string;
      role: "school_admin" | "school_staff";
      status: string;
    }>(
      `select id, email, role, status
       from invitations
       where id = $1 and school_id = $2
       limit 1`,
      [parsed.data.invitationId, schoolId]
    );
    return rows[0] ?? null;
  });

  if (!invitation || invitation.status !== "pending") {
    return errResult(
      "NOT_FOUND",
      "Undangan tidak ditemukan atau sudah tidak berstatus menunggu."
    );
  }

  const normalizedEmail = invitation.email.trim().toLowerCase();

  const meta = await withPlatformTx(async (tx) => {
    const { rows: schoolRows } = await tx.query<{ name: string }>(
      ["schools"],
      `select name from schools where id = $1 limit 1`,
      [schoolId]
    );
    const { rows: logRows } = await tx.query<{ created_at: Date }>(
      ["email_logs"],
      `select created_at
       from email_logs
       where school_id = $1
         and kind = 'user_invitation'
         and status = 'sent'
         and (recipients @> $2::jsonb or recipients @> $3::jsonb)
       order by created_at desc
       limit 1`,
      [schoolId, JSON.stringify([normalizedEmail]), JSON.stringify([invitation.email])]
    );
    return {
      schoolName: schoolRows[0]?.name || "Sekolah Anda",
      lastAttemptAt: logRows[0]?.created_at ? new Date(logRows[0].created_at) : null,
    };
  });

  if (meta.lastAttemptAt) {
    const elapsedSec = Math.floor((Date.now() - meta.lastAttemptAt.getTime()) / 1000);
    if (elapsedSec < INVITATION_RESEND_COOLDOWN_SECONDS) {
      const waitSec = Math.max(1, INVITATION_RESEND_COOLDOWN_SECONDS - elapsedSec);
      return errResult(
        "VALIDATION",
        `Tunggu ${waitSec} detik sebelum mengirim ulang email undangan ke ${invitation.email}.`
      );
    }
  }

  const mail = buildUserInvitationEmail({
    schoolName: meta.schoolName,
    role: invitation.role,
  });
  const sendRes = await sendLoggedEmail({
    schoolId,
    kind: "user_invitation",
    recipients: [normalizedEmail],
    subject: mail.subject,
    html: mail.html,
  });

  if (!sendRes.sent) {
    return errResult(
      "UNKNOWN",
      sendRes.userErrorMessage ||
        `Gagal mengirim ulang email undangan ke ${invitation.email}. Silakan coba lagi nanti.`
    );
  }

  return okResult({
    email: invitation.email,
    emailSent: true,
  });
}

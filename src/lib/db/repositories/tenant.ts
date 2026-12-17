import { withTenantTx } from "../tenant";

export interface KopLine {
  text: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
}

export interface TenantSchoolRecord {
  id: string;
  institutionType: "school" | "madrasah";
  name: string;
  shortName: string;
  schoolCode: string;
  npsn: string;
  nsm: string | null;
  headName: string;
  treasurerName: string;
  address: string;
  timezone: string;
  kopLines: KopLine[];
  logoCount: 1 | 2;
  logoLeftPath: string | null;
  logoRightPath: string | null;
  status: "trial" | "active" | "expired" | "suspended";
  trialUsed: boolean;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  activeSubscriptionId: string | null;
  trialPrintCount: number;
  profileCompleted: boolean;
  legalAcceptedAt: Date | null;
  legalAcceptedVersion: string | null;
}

export interface TenantMemberRecord {
  id: string;
  userId: string;
  schoolId: string;
  role: "school_admin" | "school_staff";
  status: "active" | "disabled";
  createdAt: Date;
  userName?: string;
  userEmail?: string;
}

export interface TenantInvitationRecord {
  id: string;
  schoolId: string;
  email: string;
  role: "school_admin" | "school_staff";
  status: "pending" | "used" | "cancelled";
  createdBy: string | null;
  createdAt: Date;
  acceptedAt: Date | null;
}

export interface NumberTemplateRecord {
  schoolId: string;
  docType: string;
  template: string;
}

/**
 * Seluruh query di repositori ini berjalan di dalam `withTenantTx(userId, ...)`
 * sehingga kebijakan RLS berbasis `auth.uid()` selalu ditegakkan [J47].
 */
export async function getTenantSchool(
  userId: string,
  schoolId: string
): Promise<TenantSchoolRecord | null> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      institution_type: "school" | "madrasah";
      name: string;
      short_name: string;
      school_code: string;
      npsn: string;
      nsm: string | null;
      head_name: string;
      treasurer_name: string;
      address: string;
      timezone: string;
      kop_lines: KopLine[];
      logo_count: 1 | 2;
      logo_left_path: string | null;
      logo_right_path: string | null;
      status: "trial" | "active" | "expired" | "suspended";
      trial_used: boolean;
      trial_started_at: Date | null;
      trial_ends_at: Date | null;
      active_subscription_id: string | null;
      trial_print_count: number;
      profile_completed: boolean;
      legal_accepted_at?: Date | null;
      legal_accepted_version?: string | null;
    }>(`select * from schools where id = $1 limit 1`, [schoolId]);

    const r = rows[0];
    if (!r) return null;

    return {
      id: r.id,
      institutionType: r.institution_type,
      name: r.name,
      shortName: r.short_name,
      schoolCode: r.school_code,
      npsn: r.npsn.trim(),
      nsm: r.nsm,
      headName: r.head_name,
      treasurerName: r.treasurer_name,
      address: r.address,
      timezone: r.timezone,
      kopLines: Array.isArray(r.kop_lines) ? r.kop_lines : [],
      logoCount: r.logo_count,
      logoLeftPath: r.logo_left_path,
      logoRightPath: r.logo_right_path,
      status: r.status,
      trialUsed: r.trial_used,
      trialStartedAt: r.trial_started_at ? new Date(r.trial_started_at) : null,
      trialEndsAt: r.trial_ends_at ? new Date(r.trial_ends_at) : null,
      activeSubscriptionId: r.active_subscription_id,
      trialPrintCount: r.trial_print_count,
      profileCompleted: r.profile_completed,
      legalAcceptedAt: r.legal_accepted_at ? new Date(r.legal_accepted_at) : null,
      legalAcceptedVersion: r.legal_accepted_version ?? null,
    };
  });
}

export async function listTenantMemberships(
  userId: string,
  schoolId: string
): Promise<TenantMemberRecord[]> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      user_id: string;
      school_id: string;
      role: "school_admin" | "school_staff";
      status: "active" | "disabled";
      created_at: Date;
      user_name: string;
      user_email: string;
    }>(
      `select m.id, m.user_id, m.school_id, m.role, m.status, m.created_at,
              u.name as user_name, u.email as user_email
       from memberships m
       join "user" u on u.id = m.user_id
       where m.school_id = $1
       order by m.created_at asc`,
      [schoolId]
    );

    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      schoolId: r.school_id,
      role: r.role,
      status: r.status,
      createdAt: new Date(r.created_at),
      userName: r.user_name,
      userEmail: r.user_email,
    }));
  });
}

export async function listTenantInvitations(
  userId: string,
  schoolId: string
): Promise<TenantInvitationRecord[]> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      school_id: string;
      email: string;
      role: "school_admin" | "school_staff";
      status: "pending" | "used" | "cancelled";
      created_by: string | null;
      created_at: Date;
      accepted_at: Date | null;
    }>(
      `select id, school_id, email, role, status, created_by, created_at, accepted_at
       from invitations
       where school_id = $1
       order by created_at desc`,
      [schoolId]
    );

    return rows.map((r) => ({
      id: r.id,
      schoolId: r.school_id,
      email: r.email,
      role: r.role,
      status: r.status,
      createdBy: r.created_by,
      createdAt: new Date(r.created_at),
      acceptedAt: r.accepted_at ? new Date(r.accepted_at) : null,
    }));
  });
}

export async function listSchoolNumberTemplates(
  userId: string,
  schoolId: string
): Promise<NumberTemplateRecord[]> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      school_id: string;
      doc_type: string;
      template: string;
    }>(
      `select school_id, doc_type, template
       from school_number_templates
       where school_id = $1
       order by doc_type asc`,
      [schoolId]
    );

    return rows.map((r) => ({
      schoolId: r.school_id,
      docType: r.doc_type,
      template: r.template,
    }));
  });
}

export async function upsertSchoolNumberTemplate(
  userId: string,
  schoolId: string,
  docType: string,
  template: string
): Promise<NumberTemplateRecord> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      school_id: string;
      doc_type: string;
      template: string;
    }>(
      `insert into school_number_templates (school_id, doc_type, template)
       values ($1, $2, $3)
       on conflict (school_id, doc_type) do update set template = excluded.template
       returning school_id, doc_type, template`,
      [schoolId, docType, template]
    );
    const r = rows[0];
    return {
      schoolId: r.school_id,
      docType: r.doc_type,
      template: r.template,
    };
  });
}

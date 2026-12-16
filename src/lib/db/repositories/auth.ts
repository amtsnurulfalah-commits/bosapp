import { getPool } from "../pool";
import { withPlatformTx } from "../platform";

export interface AuthUserRecord {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function findAuthUserById(userId: string): Promise<AuthUserRecord | null> {
  const pool = getPool();
  const { rows } = await pool.query<{
    id: string;
    name: string;
    email: string;
    email_verified: boolean;
    image: string | null;
    created_at: Date;
    updated_at: Date;
  }>(
    `select id, name, email, email_verified, image, created_at, updated_at
     from "user"
     where id = $1
     limit 1`,
    [userId]
  );

  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.email_verified,
    image: row.image,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function findAuthUserByEmail(email: string): Promise<AuthUserRecord | null> {
  const pool = getPool();
  const { rows } = await pool.query<{
    id: string;
    name: string;
    email: string;
    email_verified: boolean;
    image: string | null;
    created_at: Date;
    updated_at: Date;
  }>(
    `select id, name, email, email_verified, image, created_at, updated_at
     from "user"
     where lower(email) = lower($1)
     limit 1`,
    [email.trim()]
  );

  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.email_verified,
    image: row.image,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function upsertPlatformAdmin(userId: string, email: string): Promise<void> {
  await withPlatformTx(async (tx) => {
    await tx.query(
      ["platform_admins"],
      `insert into platform_admins (user_id, email, role)
       values ($1, $2, 'super_admin')
       on conflict (user_id) do update set email = excluded.email`,
      [userId, email.trim().toLowerCase()]
    );
  });
}

export async function isPlatformAdminUser(userId: string): Promise<boolean> {
  return withPlatformTx(async (tx) => {
    const { rows } = await tx.query<{ user_id: string }>(
      ["platform_admins"],
      `select user_id from platform_admins where user_id = $1 limit 1`,
      [userId]
    );
    return rows.length > 0;
  });
}

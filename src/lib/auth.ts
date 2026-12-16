import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { getPool, hasDatabaseUrl } from "./db/pool";
import { withPlatformTx } from "./db/platform";

export const AUTH_SESSION_EXPIRES_IN = 7200; // 2 jam absolute [B7]
export const AUTH_SESSION_UPDATE_AGE = 0; // non-sliding

export const AUTH_CONFIG_METADATA = {
  providers: ["google"] as const,
  expiresIn: AUTH_SESSION_EXPIRES_IN,
  updateAge: AUTH_SESSION_UPDATE_AGE,
  hasPasswordAuth: false,
  hasTwoFactor: false,
  googleScopes: ["openid", "email", "profile"] as const,
};

export function getSuperAdminEmails(envValue: string | undefined = process.env.SUPER_ADMIN_EMAILS): string[] {
  if (!envValue) return [];
  return envValue
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperAdminEmail(
  email: string,
  envValue: string | undefined = process.env.SUPER_ADMIN_EMAILS
): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getSuperAdminEmails(envValue).includes(normalized);
}

export function assertNotPlatformEmailForTenant(
  email: string,
  envValue: string | undefined = process.env.SUPER_ADMIN_EMAILS
): void {
  if (isSuperAdminEmail(email, envValue)) {
    throw new Error(
      "Email area platform (Super Admin) tidak boleh mendaftar atau bergabung sebagai anggota tenant."
    );
  }
}

async function ensureSuperAdminBootstrap(userId: string, email: string): Promise<void> {
  if (!hasDatabaseUrl() || !isSuperAdminEmail(email)) return;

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

function getAuthDatabasePool(): Pool {
  if (hasDatabaseUrl()) {
    return getPool();
  }
  // Placeholder pool agar import/build tanpa DATABASE_URL tidak gagal;
  // koneksi tidak dibuka sampai query dijalankan.
  return new Pool({
    connectionString: "postgresql://localhost:5432/bosapp_unconfigured",
  });
}

const googleClientId =
  process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID || "unconfigured-google-id";
const googleClientSecret =
  process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET || "unconfigured-google-secret";

export const auth = betterAuth({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  secret: process.env.AUTH_SECRET || "dev-only-secret-change-in-production-32chars",
  database: getAuthDatabasePool(),
  emailAndPassword: {
    enabled: false,
  },
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      scope: [...AUTH_CONFIG_METADATA.googleScopes],
    },
  },
  session: {
    expiresIn: AUTH_SESSION_EXPIRES_IN,
    updateAge: AUTH_SESSION_UPDATE_AGE,
    cookieCache: {
      enabled: true,
      maxAge: 60, // Cache sesi terenkripsi di cookie selama 60 detik untuk menghindari query DB berulang
    },
    modelName: "session",
    fields: {
      userId: "user_id",
      expiresAt: "expires_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  user: {
    modelName: "user",
    fields: {
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  account: {
    modelName: "account",
    fields: {
      userId: "user_id",
      accountId: "account_id",
      providerId: "provider_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      idToken: "id_token",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  verification: {
    modelName: "verification",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          try {
            if (!hasDatabaseUrl()) return;
            const pool = getPool();
            const { rows } = await pool.query<{ email: string }>(
              `select email from "user" where id = $1 limit 1`,
              [session.userId]
            );
            const email = rows[0]?.email;
            if (email && isSuperAdminEmail(email)) {
              await ensureSuperAdminBootstrap(session.userId, email);
            }
          } catch {
            // Jangan memutus login apabila bootstrap tertunda (mis. sebelum schema.sql dijalankan)
          }
        },
      },
    },
  },
});

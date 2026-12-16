import { Pool } from "pg";

declare global {
  var __bosappPgPool: Pool | undefined;
}

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool(): Pool {
  if (!hasDatabaseUrl()) {
    throw new Error(
      "DATABASE_URL belum dikonfigurasi. Tambahkan DATABASE_URL pada environment variable."
    );
  }

  if (!globalThis.__bosappPgPool) {
    globalThis.__bosappPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  }

  return globalThis.__bosappPgPool;
}

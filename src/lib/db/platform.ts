import type { PoolClient, QueryResult, QueryResultRow } from "pg";
import { getPool } from "./pool";

/**
 * Whitelist eksplisit tabel yang boleh diakses oleh jalur platform (Super Admin).
 * Tabel `documents` DILARANG KERAS masuk daftar ini [A2][J47].
 */
export const PLATFORM_TABLES = [
  "plans",
  "subscriptions",
  "payment_submissions",
  "school_balances",
  "balance_transactions",
  "manual_adjustments",
  "platform_settings",
  "bank_accounts",
  "schools",
  "memberships",
  "invitations",
  "document_sequences",
  "invoice_sequences",
  "platform_admins",
  "email_logs",
] as const;

export type PlatformTable = (typeof PLATFORM_TABLES)[number];

const PLATFORM_TABLE_SET = new Set<string>(PLATFORM_TABLES);
const FORBIDDEN_DOCUMENTS_PATTERN = /(?:^|[^a-zA-Z0-9_])"?documents"?(?:$|[^a-zA-Z0-9_])/i;

export function isPlatformTable(table: string): table is PlatformTable {
  return PLATFORM_TABLE_SET.has(table.trim().toLowerCase());
}

export function assertPlatformTable(table: string): PlatformTable {
  const normalized = table.trim().toLowerCase();
  if (!PLATFORM_TABLE_SET.has(normalized)) {
    throw new Error(
      `Akses jalur platform ditolak: tabel "${table}" tidak termasuk whitelist PLATFORM_TABLES.`
    );
  }
  return normalized as PlatformTable;
}

export function assertPlatformSqlAllowed(sql: string, tables: readonly string[]): void {
  if (tables.length === 0) {
    throw new Error("Query platform wajib mendeklarasikan minimal satu tabel dari PLATFORM_TABLES.");
  }
  for (const table of tables) {
    assertPlatformTable(table);
  }
  if (FORBIDDEN_DOCUMENTS_PATTERN.test(sql)) {
    throw new Error(
      "Akses jalur platform ditolak: Super Admin dilarang membaca atau menjoin tabel documents."
    );
  }
}

export interface PlatformTxClient {
  query<R extends QueryResultRow = QueryResultRow>(
    tables: readonly PlatformTable[],
    sql: string,
    params?: readonly unknown[]
  ): Promise<QueryResult<R>>;
}

function wrapPlatformClient(client: PoolClient): PlatformTxClient {
  return {
    async query<R extends QueryResultRow = QueryResultRow>(
      tables: readonly PlatformTable[],
      sql: string,
      params?: readonly unknown[]
    ): Promise<QueryResult<R>> {
      assertPlatformSqlAllowed(sql, tables);
      return client.query<R>(sql, params ? [...params] : undefined);
    },
  };
}

/**
 * Jalur koneksi service-role platform (Super Admin).
 * Setiap query wajib melewati whitelist `PLATFORM_TABLES` dan dilarang menyentuh `documents`.
 */
export async function withPlatformTx<T>(
  fn: (client: PlatformTxClient) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const wrapped = wrapPlatformClient(client);
    const result = await fn(wrapped);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Jalur baca cepat (read-only) untuk area platform tanpa overhead `BEGIN`/`COMMIT`.
 * Tetap memvalidasi whitelist `PLATFORM_TABLES` dan melarang akses ke `documents`.
 */
export async function platformQuery<R extends QueryResultRow = QueryResultRow>(
  tables: readonly PlatformTable[],
  sql: string,
  params?: readonly unknown[]
): Promise<QueryResult<R>> {
  assertPlatformSqlAllowed(sql, tables);
  const pool = getPool();
  return pool.query<R>(sql, params ? [...params] : undefined);
}

/**
 * Wrapper read-only yang seragam dengan `withPlatformTx`, tetapi mengeksekusi query
 * langsung ke pool tanpa transaksi `BEGIN`/`COMMIT` (hemat 2 round-trip per panggilan).
 */
export async function withPlatformRead<T>(
  fn: (client: PlatformTxClient) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const wrapped: PlatformTxClient = {
    async query<R extends QueryResultRow = QueryResultRow>(
      tables: readonly PlatformTable[],
      sql: string,
      params?: readonly unknown[]
    ): Promise<QueryResult<R>> {
      assertPlatformSqlAllowed(sql, tables);
      return pool.query<R>(sql, params ? [...params] : undefined);
    },
  };
  return fn(wrapped);
}

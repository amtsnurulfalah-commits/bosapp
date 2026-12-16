import type { PoolClient } from "pg";
import { getPool } from "./pool";

/**
 * Satu-satunya pintu eksekusi query area tenant.
 * Membuka transaksi Postgres dan menyetel klaim JWT `sub` + `role=authenticated`
 * secara transaction-local agar seluruh kebijakan RLS `auth.uid()` aktif [J47].
 */
export async function withTenantTx<T>(
  userId: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  if (!userId || typeof userId !== "string" || userId.trim().length === 0) {
    throw new Error("Klaim pengguna (userId) wajib diisi untuk menjalankan transaksi tenant.");
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    // Gabungkan penyetelan role `authenticated` & klaim JWT dalam 1 round-trip
    // (set_config(..., true) bersifat transaction-local, setara SET LOCAL)
    await client.query(
      `select
         set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', $1::text, 'role', 'authenticated')::text, true)`,
      [userId]
    );
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

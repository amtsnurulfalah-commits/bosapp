import { describe, expect, it } from "vitest";
import { Pool } from "pg";
import { assertPlatformTable } from "../platform";

const TEST_DB_URL = process.env.DATABASE_URL_TEST;

describe.skipIf(!TEST_DB_URL)("Integrasi RLS & Jalur Platform (DATABASE_URL_TEST)", () => {
  it("transaksi ber-klaim tanpa keanggotaan tidak membaca baris documents", async () => {
    const pool = new Pool({ connectionString: TEST_DB_URL });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("set local role authenticated");
      await client.query(
        `select set_config('request.jwt.claims', json_build_object('sub', 'rls-test-outsider', 'role', 'authenticated')::text, true)`
      );
      const { rows } = await client.query<{ cnt: string }>(
        `select count(*)::text as cnt from documents`
      );
      await client.query("ROLLBACK");

      expect(Number(rows[0]?.cnt ?? 0)).toBe(0);
    } finally {
      client.release();
      await pool.end();
    }
  });

  it("jalur platform dapat membaca plans dan tetap menolak documents", async () => {
    expect(() => assertPlatformTable("documents")).toThrow(/ditolak/i);

    const pool = new Pool({ connectionString: TEST_DB_URL });
    try {
      const { rows } = await pool.query<{ name: string }>(`select name from plans`);
      expect(rows.length).toBeGreaterThanOrEqual(1);
    } finally {
      await pool.end();
    }
  });
});

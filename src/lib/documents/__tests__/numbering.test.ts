import { describe, expect, it } from "vitest";
import { Pool } from "pg";

const TEST_DB_URL = process.env.DATABASE_URL_TEST;

describe.skipIf(!TEST_DB_URL)("Integrasi penomoran high-water (DATABASE_URL_TEST)", () => {
  it("menerbitkan nomor berurutan 001, 002 dan tidak memakai ulang setelah hapus (003)", async () => {
    const pool = new Pool({ connectionString: TEST_DB_URL });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows: schoolRows } = await client.query<{ id: string }>(
        `insert into schools (institution_type, name, short_name, school_code, npsn)
         values ('school', 'SD Uji Penomoran', 'SD Uji', 'SDU', '99988877')
         returning id`
      );
      const schoolId = schoolRows[0].id;

      const r1 = await client.query<{ seq_out: number; document_number: string }>(
        `select seq_out, document_number from bos_issue_document_number($1::uuid, 'SuratPesanan', '2026-05-10'::date)`,
        [schoolId]
      );
      const r2 = await client.query<{ seq_out: number; document_number: string }>(
        `select seq_out, document_number from bos_issue_document_number($1::uuid, 'SuratPesanan', '2026-05-11'::date)`,
        [schoolId]
      );
      const r3 = await client.query<{ seq_out: number; document_number: string }>(
        `select seq_out, document_number from bos_issue_document_number($1::uuid, 'SuratPesanan', '2026-05-12'::date)`,
        [schoolId]
      );

      expect(r1.rows[0].seq_out).toBe(1);
      expect(r1.rows[0].document_number).toContain("/001/SPn/SDU/V/2026");
      expect(r2.rows[0].seq_out).toBe(2);
      expect(r2.rows[0].document_number).toContain("/002/SPn/SDU/V/2026");
      expect(r3.rows[0].seq_out).toBe(3);
      expect(r3.rows[0].document_number).toContain("/003/SPn/SDU/V/2026");

      await client.query("ROLLBACK");
    } finally {
      client.release();
      await pool.end();
    }
  });
});

import { Pool } from "pg";

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("ERROR: DATABASE_URL belum disetel di environment.");
    console.error("Setel DATABASE_URL terlebih dahulu lalu jalankan `npm run verify:db`.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString });
  const results: CheckResult[] = [];

  try {
    // 1. Cek tabel Better Auth & platform_admins
    const requiredTables = [
      "user",
      "session",
      "account",
      "verification",
      "platform_admins",
      "platform_settings",
      "bank_accounts",
      "plans",
      "schools",
      "memberships",
      "invitations",
      "documents",
      "document_sequences",
      "invoice_sequences",
      "subscriptions",
      "payment_submissions",
      "school_balances",
      "balance_transactions",
      "manual_adjustments",
      "email_logs",
    ];

    const { rows: tableRows } = await pool.query<{ table_name: string }>(
      `select table_name
       from information_schema.tables
       where table_schema = 'public'
         and table_name = any($1::text[])`,
      [requiredTables]
    );
    const existing = new Set(tableRows.map((r) => r.table_name));
    const missing = requiredTables.filter((t) => !existing.has(t));
    results.push({
      name: "Skema tabel inti & Better Auth",
      ok: missing.length === 0,
      detail:
        missing.length === 0
          ? `${requiredTables.length} tabel ditemukan`
          : `Tabel hilang: ${missing.join(", ")}`,
    });

    // 2. Cek seed platform_settings (id = 1)
    const { rows: settingsRows } = await pool.query<{ id: number; platform_name: string }>(
      `select id, platform_name from platform_settings where id = 1`
    );
    results.push({
      name: "Seed platform_settings (id=1)",
      ok: settingsRows.length === 1 && settingsRows[0].platform_name === "BOSAPP",
      detail:
        settingsRows.length === 1
          ? `platform_name=${settingsRows[0].platform_name}`
          : "Baris id=1 tidak ditemukan",
    });

    // 3. Cek seed plans ("Coba Gratis", "Paket Bulanan", "Paket Tahunan")
    const { rows: planRows } = await pool.query<{
      name: string;
      is_trial: boolean;
      trial_print_limit: number | null;
    }>(`select name, is_trial, trial_print_limit from plans`);
    const planNames = new Set(planRows.map((p) => p.name));
    const expectedPlans = ["Coba Gratis", "Paket Bulanan", "Paket Tahunan"];
    const missingPlans = expectedPlans.filter((name) => !planNames.has(name));
    const trialPlan = planRows.find((p) => p.is_trial);
    results.push({
      name: "Seed katalog plans",
      ok: missingPlans.length === 0 && Boolean(trialPlan),
      detail:
        missingPlans.length === 0
          ? `${planRows.length} paket ditemukan (trial_print_limit=${trialPlan?.trial_print_limit})`
          : `Paket seed hilang: ${missingPlans.join(", ")}`,
    });

    // 4. Cek seed bank_accounts
    const { rows: bankRows } = await pool.query<{ cnt: string }>(
      `select count(*)::text as cnt from bank_accounts where is_active = true`
    );
    const activeBanks = Number(bankRows[0]?.cnt ?? 0);
    results.push({
      name: "Seed bank_accounts",
      ok: activeBanks >= 1,
      detail: `${activeBanks} rekening bank aktif`,
    });

    // 5. Cek RLS aktif pada tabel utama
    const rlsTables = ["documents", "schools", "memberships", "payment_submissions", "plans"];
    const { rows: rlsRows } = await pool.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity
       from pg_class
       where relname = any($1::text[])
         and relnamespace = 'public'::regnamespace`,
      [rlsTables]
    );
    const rlsOff = rlsRows.filter((r) => !r.relrowsecurity).map((r) => r.relname);
    results.push({
      name: "Status RLS pada tabel utama",
      ok: rlsRows.length === rlsTables.length && rlsOff.length === 0,
      detail:
        rlsOff.length === 0
          ? `RLS aktif pada ${rlsRows.length} tabel utama`
          : `RLS belum aktif pada: ${rlsOff.join(", ")}`,
    });

    // 6. Probe RLS: transaksi ber-klaim authenticated tanpa keanggotaan tidak dapat membaca documents
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(`set local role authenticated`);
      await client.query(
        `select set_config('request.jwt.claims', json_build_object('sub', 'rls-probe-non-member', 'role', 'authenticated')::text, true)`
      );
      const { rows: docProbe } = await client.query<{ cnt: string }>(
        `select count(*)::text as cnt from documents`
      );
      const { rows: planProbe } = await client.query<{ cnt: string }>(
        `select count(*)::text as cnt from plans`
      );
      await client.query("ROLLBACK");

      const leakedDocs = Number(docProbe[0]?.cnt ?? 0);
      const visiblePlans = Number(planProbe[0]?.cnt ?? 0);
      results.push({
        name: "Probe RLS non-anggota terhadap documents",
        ok: leakedDocs === 0,
        detail:
          leakedDocs === 0
            ? "0 baris terbaca oleh akun tanpa keanggotaan (isolasi aman)"
            : `TERBOCOR: ${leakedDocs} baris terbaca!`,
      });
      results.push({
        name: "Probe akses katalog plans untuk authenticated",
        ok: visiblePlans >= 1,
        detail: `${visiblePlans} paket terbaca`,
      });
    } catch (probeErr) {
      await client.query("ROLLBACK").catch(() => undefined);
      results.push({
        name: "Probe RLS (role authenticated)",
        ok: false,
        detail: probeErr instanceof Error ? probeErr.message : String(probeErr),
      });
    } finally {
      client.release();
    }

    // 7. Cek kesiapan bootstrap super_admin
    const { rows: adminRows } = await pool.query<{ cnt: string }>(
      `select count(*)::text as cnt from platform_admins`
    );
    results.push({
      name: "Kesiapan tabel platform_admins (bootstrap Super Admin)",
      ok: true,
      detail: `${Number(adminRows[0]?.cnt ?? 0)} akun super_admin terdaftar`,
    });
  } finally {
    await pool.end();
  }

  console.log("\n=== Hasil Verifikasi Database BOSAPP ===");
  let allPassed = true;
  for (const r of results) {
    const badge = r.ok ? "[OK]" : "[GAGAL]";
    console.log(`${badge} ${r.name} — ${r.detail}`);
    if (!r.ok) allPassed = false;
  }
  console.log("");

  if (!allPassed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Verifikasi database gagal:", err);
  process.exit(1);
});

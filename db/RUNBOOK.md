# Runbook Database BOSAPP (`db/schema.sql`)

Dokumen ini memandu eksekusi manual skema database BOSAPP ke Supabase serta verifikasi seed dan kebijakan Row Level Security (RLS).

## 1. Aturan Penting

- **Eksekusi manual oleh pemilik proyek**: aplikasi tidak pernah menjalankan `db/schema.sql` secara otomatis.
- **Satu sumber kebenaran**: seluruh definisi tabel, indeks unik, fungsi penomoran, trigger, kebijakan RLS, dan data seed berasal dari berkas tunggal [`db/schema.sql`](./schema.sql).
- **Idempotensi**: `db/schema.sql` aman dijalankan ulang (menggunakan `create table if not exists`, `create or replace function`, `drop policy if exists`, dan `on conflict do nothing`).
- **Larangan**: **JANGAN** menjalankan ulang berkas SQL modifikasi terpisah di luar `db/schema.sql` yang sama. Setiap perubahan skema di masa depan wajib melalui pembaruan terkendali pada skema resmi.

## 2. Langkah Eksekusi di Supabase SQL Editor

1. Masuk ke dashboard proyek Supabase Anda.
2. Buka menu **SQL Editor** → klik **New query**.
3. Salin seluruh isi berkas `db/schema.sql` dari repositori ini (tanpa mengubah sebagian).
4. Tempel ke SQL Editor dan klik **Run**.
5. Pastikan hasil eksekusi menampilkan **Success. No rows returned** tanpa galat.
6. (Opsional untuk menguji idempotensi) Klik **Run** sekali lagi pada isi berkas yang persis sama — harus tetap sukses tanpa galat.

## 3. Verifikasi Seed & RLS

Setelah `DATABASE_URL` (pooled connection string port 6543, `?pgbouncer=true`) terpasang pada `.env.local`, jalankan perintah berikut di folder `bosapp/`:

```bash
npm run verify:db
```

Skrip `scripts/verify-db.mts` akan memeriksa:

1. **Tabel Better Auth**: `"user"`, `session`, `account`, `verification` tersedia.
2. **Data seed bawaan**:
   - `platform_settings` baris `id = 1` (`platform_name = 'BOSAPP'`).
   - `bank_accounts` minimal 1 rekening aktif (`Bank Contoh`).
   - `plans` memuat paket `"Coba Gratis"` (`is_trial = true`, `trial_print_limit = 3`), `"Paket Bulanan"`, dan `"Paket Tahunan"`.
3. **Probe RLS**:
   - RLS aktif (`relrowsecurity = true`) pada tabel `documents`, `schools`, `memberships`, `payment_submissions`, dan tabel tenant lainnya.
   - Transaksi ber-klaim `authenticated` tanpa keanggotaan (`sub = 'rls-probe-non-member'`) tidak dapat membaca baris pada `documents`.
   - Jalur platform dapat membaca katalog `plans`, sementara akses platform ke `documents` ditolak oleh whitelist.
4. **Kesiapan bootstrap Super Admin**: tabel `platform_admins` siap menerima akun dari `SUPER_ADMIN_EMAILS` pada login Google pertama.

## 4. Uji Integrasi RLS (Opsional dengan DB Dev/Test)

Jika Anda memiliki database pengujian terpisah (`DATABASE_URL_TEST`), jalankan:

```bash
DATABASE_URL_TEST="postgresql://..." npx vitest run src/lib/db/__tests__/rls.test.ts
```

Jika `DATABASE_URL_TEST` tidak disetel, suite integrasi ini otomatis dilewati tanpa galat.

# BOSAPP

Aplikasi SaaS multi-tenant untuk pengelolaan 10 tipe dokumen SPJ pengadaan dana BOS sekolah dan madrasah.

## Stack Teknis

- **Next.js (App Router) + TypeScript**
- **Tailwind CSS v3** (identitas visual indigo–sky)
- **Better Auth** (Google OAuth only, sesi absolute 2 jam / 7200 detik)
- **PostgreSQL (Supabase)** via driver `pg` transaksional + Row Level Security (RLS)
- **Zod** untuk validasi bersama klien & server
- **Vitest** untuk unit test

## Menjalankan Secara Lokal

```bash
npm install
cp .env.example .env.local
# Lengkapi nilai .env.local sesuai panduan di bawah
npm run dev
```

Perintah verifikasi kualitas:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Penyiapan Database Supabase (`db/schema.sql`)

Berkas `db/schema.sql` bersifat idempoten dan **tidak dieksekusi otomatis** oleh aplikasi. Jalankan secara manual satu kali oleh pemilik proyek:

1. Buka dashboard Supabase proyek Anda → menu **SQL Editor**.
2. Buka seluruh isi berkas `db/schema.sql`, salin, dan tempel ke SQL Editor.
3. Klik **Run** untuk membuat seluruh tabel (Better Auth, platform, tenant, dokumen, langganan, saldo, pembayaran, log email), fungsi penomoran, trigger, kebijakan RLS, dan data seed awal (`platform_settings`, rekening contoh, paket Coba Gratis/Bulanan/Tahunan).
4. Untuk memastikan idempotensi, berkas yang sama aman dijalankan ulang tanpa galat.

## Ringkasan Panduan Google OAuth Login (Rujukan Seksi 20)

1. Buka **Google Cloud Console** → buat project baru → konfigurasi **OAuth consent screen** (User Type: External, App name: **BOSAPP**).
2. Buka **Credentials** → **Create credentials** → **OAuth client ID** → pilih **Web application**.
3. Tambahkan **Authorized JavaScript origins**:
   - `https://bosapp.vercel.app`
   - `http://localhost:3000` (untuk pengembangan lokal)
4. Tambahkan **Authorized redirect URIs**:
   - `https://bosapp.vercel.app/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google`
5. Salin Client ID dan Client Secret ke environment variable `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` (dan `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`).
6. Pastikan scope hanya `openid email profile` — **jangan** menambahkan scope Gmail pada OAuth client login ini. Relai pengiriman email memakai OAuth client terpisah (`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`).

## Daftar Environment Variable

Lihat `.env.example` untuk daftar lengkap seluruh variabel:

- `NEXT_PUBLIC_APP_URL`
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `SUPER_ADMIN_EMAILS`
- `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `MAIL_FROM`
- `DATABASE_URL`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `NEXT_PUBLIC_SUPABASE_URL`

## Langkah Deploy ke Vercel

1. Hubungkan repositori ke Vercel dan atur **Root Directory** ke `bosapp`.
2. Pasang seluruh environment variable pada **Project → Settings → Environment Variables** (jangan pernah menyimpan rahasia nyata di repositori).
3. Pastikan `db/schema.sql` sudah dieksekusi di SQL Editor Supabase dan bucket Storage `bosapp` telah dibuat.
4. Lakukan deploy. Setelah aktif, buka `/masuk` dan masuk dengan email yang tercantum di `SUPER_ADMIN_EMAILS` untuk memicu bootstrap peran `super_admin`.

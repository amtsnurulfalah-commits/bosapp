# Daftar Periksa UAT — BOSAPP (Kriteria Penerimaan 1–22)

Daftar periksa verifikasi manual dan otomatis yang memetakan satu-per-satu seluruh butir **Kriteria Penerimaan (Seksi 24)** `SPESIFIKASI-TEKNIS-BOSAPP.md` sebelum rilis produksi `https://bosapp.vercel.app`.

| # | Kriteria Penerimaan | Langkah Verifikasi / Bukti | Status |
|---|---|---|---|
| 1 | `db/schema.sql` berhasil dijalankan di SQL Editor Supabase tanpa galat & idempoten | Jalankan `db/schema.sql` 2x di Supabase SQL Editor (rujukan `db/RUNBOOK.md`) lalu jalankan `npm run verify:db`. | [ ] Manual Supabase |
| 2 | Pendaftaran tenant baru (`/daftar`) menghasilkan trial aktif, `school_admin`, email welcome, trial sekali seumur akun | Daftar akun Google baru di `/daftar`; cek `schools.status='trial'`, `trial_used=true`, `memberships.role='school_admin'`, dan baris `email_logs` `welcome`. | [x] Unit & Kode Terverifikasi |
| 3 | Login Google: terundang auto-join, tanpa undangan → `/bergabung`, `SUPER_ADMIN_EMAILS` → `/admin` & ditolak gabung tenant | Uji login 3 akun Google (terundang, baru, super admin); cek `src/lib/__tests__/auth-config.test.ts` & `src/lib/users/on-login.ts`. | [x] Unit & Kode Terverifikasi |
| 4 | Sesi berakhir tepat 2 jam (`expiresIn === 7200`, `updateAge === 0`); meter sesi per detik hijau→kuning→merah | Cek `src/lib/__tests__/auth-config.test.ts` dan `SessionMeter.tsx` di sidebar `/app`. | [x] Terverifikasi |
| 5 | Batas akun paket (termasuk 1 akun) menolak undangan melebihi batas; batal undangan bebaskan slot; akun nonaktif ditolak masuk | Cek `src/lib/users/__tests__/account-limit.test.ts`, `/app/pengguna`, dan penolakan `disabled` di `on-login.ts`. | [x] Terverifikasi |
| 6 | Pembuatan dokumen tanpa profil lengkap ditolak kode `PROFILE_REQUIRED` | Coba simpan dokumen saat `schools.profile_completed = false` → toast + redirect `/app/pengaturan`. | [x] Terverifikasi |
| 7 | 10 tipe dokumen dapat dibuat, divalidasi LIMITS, dinomori template default, dan diedit tanpa mengubah `documentNumber`/`seq`/`year`/`createdAt` | Cek `src/lib/documents/__tests__/schemas.test.ts`, `totals.test.ts`, dan `service.ts`. | [x] Terverifikasi |
| 8 | Hapus dokumen tidak menyebabkan nomor dipakai ulang (high-water mark) | Cek `bos_issue_document_number` di `db/schema.sql` & `src/lib/documents/__tests__/numbering.test.ts`. | [x] Terverifikasi |
| 9 | Seluruh resolver rantai autofill identik aplikasi lama (PO→Penawaran→SPPH→BAKNH→Revisi→Persetujuan→Tagihan→BA→Kuitansi→STT) | Cek 10 skenario di `src/lib/documents/__tests__/chain.test.ts`. | [x] Terverifikasi (10/10 lulus) |
| 10 | Komponen acuan: opsi manual, checkbox salin, info acuan, kunci field + pengecualian harga/kondisi, buka kembali, datalist pemasok | Cek `ReferenceField.tsx`, `DocumentForm.tsx`, dan `listSuppliers()`. | [x] Terverifikasi |
| 11 | Cetak F4 (STT lanskap, serif vendor) & Cetak Paket berurutan dengan page-break | Cek `src/styles/print.css`, `src/lib/print/__tests__/pdf.test.ts`, `package.test.ts`. | [x] Terverifikasi |
| 12 | Trial: cetak ke-4 ditolak toast; Cetak Paket & kirim email nonaktif; trial habis → read-only (`TenantStatusModal` untuk admin, staff keluar) | Cek `POST /api/print`, `evaluatePrintPermission`, `resolveTenantState`, dan `TenantStatusModal.tsx`. | [x] Terverifikasi |
| 13 | Rumus tagihan §11.5, baris fee terpisah di invoice, topup kena fee hanya QRIS > Rp500.000, paket selalu kena fee | Cek `src/lib/billing/__tests__/calc.test.ts` & `src/lib/email/__tests__/templates.test.ts`. | [x] Terverifikasi |
| 14 | Kode unik 3–4 digit unik aktif; saldo penuh menghasilkan `total_due = 0` tanpa metode/kode unik/bukti | Cek `bos_generate_unique_code` & `calc.test.ts`. | [x] Terverifikasi |
| 15 | Verifikasi nominal beda sedikit pun ditolak; alasan penolakan terlihat tenant; batal/tolak kembalikan saldo tertahan; ajukan ulang nomor baru | Cek `verify.test.ts`, `verify.ts`, `cancel.ts`, dan `/admin/pembayaran`. | [x] Terverifikasi |
| 16 | Perpanjangan aktif bertumpuk dari `period_end` lama; kadaluarsa dari tanggal verifikasi; penyesuaian manual tercatat di `manual_adjustments` | Cek `calc.test.ts` (`computeNewSubscriptionPeriod`) & `manual.ts`. | [x] Terverifikasi |
| 17 | Add-on kuota: min gabungan 5, subtotal ≤ Rp2.000.000, hanya `school_admin` saat `active`, prioritas paket→add-on per jenis, add-on tidak hangus | Cek `src/lib/quota/__tests__/rules.test.ts` & `consume.ts`. | [x] Terverifikasi |
| 18 | Kirim ke Email: maks 2 penerima, PDF identik hasil cetak, kurangi kuota 1 saat berhasil, semua tercatat di `email_logs` | Cek `src/lib/documents/__tests__/send.test.ts`, `send.ts`, dan `SendEmailDialog.tsx`. | [x] Terverifikasi |
| 19 | Landing page menampilkan katalog paket langsung dari data + kartu trial jujur + tombol trial sesuai syarat | Cek `src/app/page.tsx` dan `src/components/landing/Pricing.tsx`. | [x] Terverifikasi |
| 20 | RLS isolasi `documents` & jalur platform tidak pernah membaca `documents` | Cek `platform-whitelist.test.ts`, `rls.test.ts`, `npm run verify:db`. | [x] Terverifikasi |
| 21 | Seluruh env §20 terpasang di Vercel; 2 OAuth client terpisah; login tidak meminta scope Gmail | Cek `.env.example`, `auth-config.test.ts`, dan konfigurasi Vercel Project Settings. | [ ] Manual Vercel |
| 22 | Keunikan NPSN/NSM/Nama/Nama Singkat lintas platform, NSM wajib madrasah, zona waktu tenant | Cek `register.test.ts`, `tenant.test.ts`, dan `date.test.ts`. | [x] Terverifikasi |

# Rencana Implementasi: Media Proxy, Aktivasi Email & Image Lightbox

Dokumen ini memuat rencana teknis terstruktur untuk mengeksekusi 3 paket perbaikan dan fitur pada aplikasi BOSAPP secara aman, terukur, dan terverifikasi tanpa memutus kontrak fitur eksisting.

---

## Ringkasan Ruang Lingkup

| Paket | Fokus Utama | Dampak Bisnis & Keamanan |
| :---: | :--- | :--- |
| **Paket 1** | **Internal Media Proxy (`/api/media/[...path]`), Perbaikan Render Gambar & Avatar Google** | Mengatasi seluruh *broken image* di aplikasi sambil menjaga bucket Supabase `bosapp` tetap **100% Private**, plus fallback aman pada seluruh `<img>` dan foto profil Google. |
| **Paket 2** | **Aktivasi Email Undangan (`user_invitation`), Email Welcome (`welcome`) & Tombol Kirim Ulang** | Menghapus seluruh stub Fase 3 yang tertinggal agar email undangan (`school_admin`/`school_staff`) dan email selamat datang benar-benar terkirim via Gmail API, lengkap dengan tombol Kirim Ulang ber-cooldown 60 detik. |
| **Paket 3** | **Komponen Lightbox Gambar Profesional (`view-only + zoom`)** | Memberikan pengalaman pratinjau gambar yang modern dan intuitif untuk seluruh gambar konten (logo pengaturan, QRIS, KOP cetak, dan bukti pembayaran), tanpa mengganggu navigasi logo brand, avatar Google, maupun hasil cetak F4/Folio. |

---

## Paket 1 — Perbaikan Render Gambar & Internal Media Proxy

### 1.1. Desain Keamanan & Aturan Path (`src/lib/media-access.ts`)
Pisahkan logika validasi path ke modul murni agar mudah diuji secara unit:
- **Normalisasi & Anti-Traversal:**
  - Tolak path kosong, segmen `.` / `..`, karakter `\`, karakter kontrol, atau ekstensi di luar `png`, `jpg`, `jpeg`, `webp`.
- **Klasifikasi Akses:**
  1. **Publik (whitelist gambar aman):**
     - `platform/logo.png` atau `platform/logo-<digits>.<ext>`
     - `platform/qris.png` atau `platform/qris-<digits>.<ext>`
     - `school/<schoolId>/logos/(left|right)-<digits>.<ext>` *(agar sederhana saat pratinjau & cetak KOP)*
     - Header cache:
       - File bertimestamp: `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`
       - File statis lama (`platform/logo.png`, `platform/qris.png`): `Cache-Control: public, max-age=60, must-revalidate`
  2. **Terproteksi (RBAC ketat):**
     - `school/<schoolId>/payment-proofs/<filename>.<ext>`
     - Hanya boleh diakses oleh:
       - `super_admin` (dicek via `getServerSession()` + `checkIsSuperAdmin()`), **atau**
       - `school_admin` yang aktif pada `schoolId` yang sama (dicek read-only terhadap `memberships` dengan `status = 'active'` dan `role = 'school_admin'`).
     - Respons gagal: HTTP `401` (belum login) atau `403` (bukan `super_admin` / bukan `school_admin` pemilik `schoolId`), **bukan** redirect HTML.
     - Header cache: `Cache-Control: private, no-store`.
  3. **Ditolak Keras (`403 Forbidden`):**
     - Semua path lain termasuk `school/<schoolId>/invoices/*.pdf`, path tak dikenal, atau file non-gambar.

### 1.2. Route Handler (`src/app/api/media/[...path]/route.ts`)
- Mengunduh objek dari bucket private `bosapp` melalui `downloadFromStorageWithMeta()` (tambahan helper di `src/lib/storage.ts` yang mengembalikan `{ buffer, contentType }`, tetap mempertahankan `downloadFromStorage()` untuk kompatibilitas).
- Menentukan `Content-Type` aman (`image/png`, `image/jpeg`, `image/webp`) berdasarkan metadata/magic bytes/ekstensi.
- Menambahkan header keamanan:
  - `X-Content-Type-Options: nosniff`
  - `Content-Security-Policy: default-src 'none'; sandbox`
- Mengembalikan HTTP `404` bila objek tidak ditemukan di Storage.

### 1.3. Pembaruan Storage & Upload Asset
- **`src/lib/storage.ts`:**
  - Tambah `buildPlatformAssetPath(kind: "logo" | "qris", extension: string)` → `platform/${kind}-${Date.now()}.${extension}`.
  - Arahkan `getPublicStorageUrl(objectPath)` agar mengembalikan `/api/media/${cleanPath}` (tetap `null` jika `objectPath` kosong, dan aman jika `objectPath` sudah berupa `http://`/`https://` atau `/api/media/...`).
  - Tambah `getProtectedProofUrl(objectPath)` → `/api/media/${cleanPath}` khusus untuk path `payment-proofs`.
- **`src/app/admin/pengaturan/actions.ts`:**
  - Ubah `uploadPlatformAssetAction` agar memakai `buildPlatformAssetPath(kind, validated.extension)`, menghapus file lama (`deleteFromStorage(oldPath)`) bila berbeda, dan menambahkan `revalidatePath("/masuk")` pada `revalidateBrandingPaths()`.
- **`src/app/admin/pembayaran/actions.ts`:**
  - Arahkan `getProofSignedUrlAction(proofPath)` agar memvalidasi `proofPath` adalah path `payment-proofs` sah lalu mengembalikan `{ url: getProtectedProofUrl(proofPath) }` (tetap menjaga kontrak return `ActionResult<{ url: string | null }>`).

### 1.4. Perbaikan Foto Profil Google & Fallback Aman `<img>`
- **`src/components/layout/UserMenuDropdown.tsx`:**
  - Tambahkan `referrerPolicy="no-referrer"` pada kedua `<img>` foto profil Google (tombol trigger & header dropdown).
  - Tambahkan state `avatarError` (di-reset saat `userImage` berubah) + `onError={() => setAvatarError(true)}` agar otomatis jatuh ke avatar inisial jika CDN Google gagal memuat.
- **Komponen Fallback Gambar (`src/components/ui/SafeImage.tsx` atau di dalam `LightboxImage.tsx`):**
  - Tambahkan fallback `onError` bersih pada titik logo navigasi (`Sidebar.tsx`, `LegalPageShell.tsx`, `masuk/page.tsx`) serta gambar konten (`KopSection.tsx`, `KopHeader.tsx`, `LangganankuClient.tsx`, `PengaturanAdminClient.tsx`, `PembayaranAdminClient.tsx`) agar tidak pernah muncul ikon *broken image* mentah dari browser.

---

## Paket 2 — Aktivasi Email Undangan, Email Welcome & Kirim Ulang

### 2.1. Normalisasi Template Email & HTML Escaping
- **`src/lib/email/templates/layout.ts`:**
  - Tambah helper `escapeHtml(value: string)` dan `resolveAppBaseUrl(appUrl?: string)` yang membaca `appUrl || process.env.NEXT_PUBLIC_APP_URL || "https://mybosapp.vercel.app"` serta menghapus *trailing slash* (`replace(/\/+$/, "")`).
  - Gunakan `resolveAppBaseUrl()` pada tautan footer `renderEmailShell` (menghapus hardcode `https://bosapp.vercel.app`).
- **`src/lib/email/templates/user_invitation.ts`:**
  - Gunakan `resolveAppBaseUrl(params.appUrl)` dan `escapeHtml(params.schoolName)` pada body HTML.
- **`src/lib/email/templates/welcome.ts`:**
  - Gunakan `resolveAppBaseUrl(params.appUrl)`, `escapeHtml(params.adminName)`, dan `escapeHtml(params.schoolName)` pada body HTML.

### 2.2. Aktivasi Pengiriman Email Undangan & Kirim Ulang
- **`src/lib/users/invitations.ts`:**
  - Hapus stub Fase 3 (`insert into email_logs ... status = 'failed'`).
  - Pada `createInvitation()`:
    - Ambil nama sekolah (`schools.name`) untuk konten email.
    - Bangun email via `buildUserInvitationEmail({ schoolName, role })` lalu kirim via `sendLoggedEmail({ schoolId, kind: "user_invitation", recipients: [email], subject, html })`.
    - Tetap kembalikan `okResult({ invitationId, email, role, emailSent: sendRes.sent, emailError: sendRes.errorMessage })` sehingga undangan tetap tersimpan `pending` walaupun Gmail sedang gagal/timeout.
  - Tambah fungsi `resendInvitationEmail(adminUserId, schoolId, invitationId)`:
    - Pastikan undangan ada, milik `schoolId`, dan berstatus `pending`.
    - Cek **cooldown 60 detik** pada `email_logs` (`kind = 'user_invitation'`, `school_id = $1`, `recipients @> jsonb_build_array($2)`, `created_at > now() - interval '60 seconds'`). Jika masih dalam masa jeda, kembalikan `errResult("VALIDATION", "Tunggu X detik sebelum mengirim ulang email undangan.")`.
    - Kirim ulang via `buildUserInvitationEmail()` + `sendLoggedEmail()`.
- **`src/app/app/pengguna/actions.ts`:**
  - Ekspor `resendInvitationAction(invitationId)` (hanya `school_admin` via `requireTenantSession()`).
  - Perbarui tipe return `inviteUserAction` agar menyertakan `emailSent` dan `emailError`.
- **`src/components/users/InviteDialog.tsx`:**
  - Bedakan pesan toast berdasarkan `res.data.emailSent`:
    - Jika `true`: `"Undangan untuk {email} dibuat dan email undangan telah dikirim."` (`success`)
    - Jika `false`: `"Undangan tersimpan, namun email gagal dikirim — pengguna tetap dapat langsung masuk dengan Google atau klik Kirim Ulang."` (`info` / `error`)
- **`src/components/users/InvitationsTable.tsx`:**
  - Tambahkan tombol **"Kirim Ulang"** pada baris undangan berstatus `pending` di samping tombol **Batalkan**, lengkap dengan loading state per-baris (`resendingId`) dan pencegahan double-click.

### 2.3. Aktivasi Email Selamat Datang (`welcome`)
- **`src/lib/tenant/register.ts`:**
  - Hapus stub Fase 3 (`insert into email_logs ... kind = 'welcome' ... status = 'failed'`).
  - Setelah transaksi pendaftaran sekolah sukses di-commit, kirim email selamat datang via `buildWelcomeEmail({ schoolName, adminName, trialDays, trialPrintLimit })` dan `sendLoggedEmail({ schoolId, kind: "welcome", recipients: [adminEmail], subject, html })`.
  - Pastikan kegagalan pengiriman email tidak membatalkan pendaftaran sekolah (tetap tercatat di `email_logs`).

---

## Paket 3 — Komponen Image Lightbox (`view-only + zoom`)

### 3.1. Komponen Inti (`src/components/ui/ImageLightbox.tsx`)
- **Kontrol & Interaksi (`view-only + zoom`):**
  - Toolbar melayang modern (backdrop blur gelap): judul/caption gambar, tombol **Zoom Out (`-`)**, indikator persentase (`100%` — klik untuk reset), tombol **Zoom In (`+`)**, dan tombol **Tutup (`X`)**.
  - Rentang zoom: `50%` hingga `300%` (step `25%`), mendukung *double-click* pada gambar untuk toggle `100% ↔ 200%`, serta drag/pan halus saat zoom > `100%`.
  - Aksesibilitas & stabilitas modal:
    - `role="dialog"`, `aria-modal="true"`, `aria-label` jelas.
    - Tutup dengan tombol `Escape` dan klik backdrop luar.
    - Body scroll lock aman (dipulihkan saat unmount/tutup), *focus restoration* ke elemen pemicu, dan reset state zoom/pan setiap kali dibuka/ditutup.
    - Dibungkus kelas `no-print` dan `z-[70]` (di atas modal standar `z-50` & toast `z-[60]`).
    - Loading skeleton & fallback error bersih jika gambar gagal dimuat di dalam Lightbox.
- **Komponen Pembungkus (`src/components/ui/LightboxImage.tsx`):**
  - Membungkus `<img>` konten agar interaktif (`cursor-zoom-in`, hover cue halus, aksesibel via keyboard `Enter`/`Space`), mengelola state `error` fallback, dan membuka `ImageLightbox` saat diklik.

### 3.2. Titik Penerapan & Pengecualian
- **Diterapkan Lightbox:**
  1. **Pengaturan Platform Admin** (`src/app/admin/pengaturan/PengaturanAdminClient.tsx`): Pratinjau Logo Platform & QRIS.
  2. **Langgananku Tenant** (`src/app/app/langgananku/LangganankuClient.tsx`): Gambar QRIS pembayaran & tombol baru **"Lihat Bukti"** pada riwayat pengajuan yang memiliki `proofPath` (memuat `/api/media/<proofPath>` di Lightbox).
  3. **Pengaturan KOP Sekolah** (`src/components/settings/KopSection.tsx`): Pratinjau Logo Kiri & Logo Kanan.
  4. **Pratinjau Dokumen SPJ** (`src/components/print/KopHeader.tsx`): Logo Kiri & Logo Kanan pada KOP surat (dengan `no-print` penuh pada overlay/cue agar hasil cetak F4/Folio tetap 100% identik).
  5. **Verifikasi Pembayaran Super Admin** (`src/app/admin/pembayaran/PembayaranAdminClient.tsx`): Mengganti modal pratinjau bukti bayar lama dengan `ImageLightbox` (tetap memicu via tombol **Bukti**).
- **Dikecualikan dari Lightbox (sesuai kesepakatan):**
  - Foto profil akun Google pengguna (`UserMenuDropdown.tsx`).
  - Logo navigasi brand link (`HeroHeader.tsx`, `Sidebar.tsx`, `LegalPageShell.tsx`, `masuk/page.tsx`).

---

## Urutan Eksekusi Implementasi

1. **Tahap 1 — Fondasi Media & Storage:**
   - Buat `src/lib/media-access.ts` + unit test `src/lib/__tests__/media-access.test.ts`.
   - Perbarui `src/lib/storage.ts` dan buat `src/app/api/media/[...path]/route.ts`.
   - Perbarui `src/app/admin/pengaturan/actions.ts` dan `src/app/admin/pembayaran/actions.ts`.
2. **Tahap 2 — Aktivasi Email & Kirim Ulang:**
   - Perbarui template email (`layout.ts`, `user_invitation.ts`, `welcome.ts`) + unit test `src/lib/email/__tests__/templates.test.ts`.
   - Aktifkan pengiriman di `src/lib/users/invitations.ts` (+ `resendInvitationEmail` cooldown 60 detik) & `src/lib/tenant/register.ts`.
   - Perbarui `src/app/app/pengguna/actions.ts`, `InviteDialog.tsx`, dan `InvitationsTable.tsx`.
3. **Tahap 3 — Image Lightbox & Fallback Gambar Global:**
   - Buat `src/components/ui/ImageLightbox.tsx` dan `src/components/ui/LightboxImage.tsx`.
   - Perbarui `UserMenuDropdown.tsx` (`referrerPolicy="no-referrer"` + fallback inisial) dan fallback logo navigasi (`Sidebar.tsx`, `LegalPageShell.tsx`, `masuk/page.tsx`).
   - Pasang Lightbox di `PengaturanAdminClient.tsx`, `LangganankuClient.tsx` (+ tombol *Lihat Bukti*), `KopSection.tsx`, `KopHeader.tsx`, dan `PembayaranAdminClient.tsx`.
4. **Tahap 4 — Dokumentasi & Validasi Menyeluruh:**
   - Perbarui [docs/daftar-modal.md](file:///e:/SPJ%20APP/bosapp/docs/daftar-modal.md) untuk mencatat komponen `ImageLightbox`.
   - Jalankan `npm run typecheck`, `npm run lint`, `npm test`, dan `npm run build`.

---

## Kriteria Penerimaan & Daftar Uji

- [ ] **Media Proxy & Keamanan:**
  - `platform/logo*`, `platform/qris*`, `school/{id}/logos/*` merender gambar `200 OK` dari bucket private `bosapp`.
  - `school/{id}/payment-proofs/*` merender `200 OK` hanya untuk `super_admin` dan `school_admin` pemilik `schoolId`; mengembalikan `401`/`403` untuk guest, staf, atau admin sekolah lain.
  - Path traversal (`..`), `invoices/*.pdf`, dan ekstensi non-gambar ditolak `403`.
- [ ] **Avatar & Fallback:**
  - Foto profil Google di Navbar/Dropdown memakai `referrerPolicy="no-referrer"` dan jatuh ke inisial jika gagal muat.
  - Tidak ada ikon *broken image* mentah di seluruh halaman.
- [ ] **Email Undangan & Welcome:**
  - Mengundang `school_admin` / `school_staff` mengirim email nyata via Gmail API dan tercatat di `email_logs`.
  - Pendaftaran sekolah baru mengirim email `welcome` via Gmail API (tidak ada lagi stub Fase 3 di codebase).
  - Kegagalan Gmail tidak membatalkan undangan `pending` dan menampilkan toast jujur.
  - Tombol **Kirim Ulang** bekerja pada undangan `pending` dan menolak spam dalam jeda 60 detik.
- [ ] **Image Lightbox:**
  - Seluruh gambar konten dapat diklik dan dibuka dalam Lightbox (`view-only + zoom`, `Escape`, klik luar, responsif mobile/desktop).
  - Logo navigasi dan avatar Google tetap dikecualikan.
  - Hasil cetak F4/Folio pada `KopHeader` bebas dari artefak UI Lightbox.
- [ ] **Build & Regresi:**
  - `npm run typecheck`, `npm run lint`, `npm test`, dan `npm run build` seluruhnya lulus tanpa error.

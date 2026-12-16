# Rencana Implementasi: Upgrade UI/UX Navigasi (Sidebar, Navbar, Footer) & 3 Halaman Legal Publik

Dokumen ini menjadi panduan implementasi yang terukur, terarah, dan sistematis untuk meningkatkan kualitas UI/UX pada area **Tenant (`/app/*`)** dan **Super Admin (`/admin/*`)**, menyinkronkan identitas & kontak platform dari database, serta menambahkan 3 halaman legal publik (**Syarat & Ketentuan**, **Kebijakan Privasi**, dan **Keamanan Data**).

---

## 1. Ringkasan Keputusan Desain yang Disepakati

| Aspek | Keputusan Final |
| --- | --- |
| **Tema Sidebar** | **Tenant (`/app/*`):** Light (bersih & modern). **Super Admin (`/admin/*`):** Dark Slate (`#0f172a`) agar kontras tegas sebagai *Platform Control Plane*. |
| **Brand Sidebar** | Sinkron dinamis dengan `platform_name` dan `logo_path` dari `platform_settings` (fallback lencana `BA` + `BOSAPP`). |
| **Desktop Mini-Rail** | Sidebar dapat diciutkan (`w-64` ↔ `w-[72px]`, ikon + tooltip) dengan preferensi tersimpan di `localStorage`. |
| **Grup Menu Tenant** | `Dashboard` di atas + **3 fase dokumen collapsible** (*Pemesanan & Penawaran*, *Negosiasi & Persetujuan*, *Penagihan & Serah Terima*) + grup **Sistem & Akun** (*collapsible*, khusus `school_admin`). Default semua grup **terbuka**. |
| **Grup Menu Super Admin** | `Dashboard` di atas + **2 grup collapsible**: *Operasional & Tenant* (dengan **badge live jumlah pending** hanya di menu *Verifikasi Pembayaran*) dan *Katalog & Platform*. Default semua grup **terbuka**. |
| **Navbar (`no-print`)** | Sticky glassmorphic topbar. **Desktop:** Toggle mini-rail + Breadcrumb dinamis (kiri); Status Pill khusus `school_admin` + User Menu Dropdown (kanan). **Mobile (`< md`):** Tombol menu drawer + judul halaman aktif (kiri); Avatar User Dropdown (kanan). Status Pill disembunyikan untuk `school_staff`. |
| **Profil & `SessionMeter`** | Dipindah ke **User Menu Dropdown** di pojok kanan Navbar (sidebar lebih lega). Watcher kedaluwarsa sesi tetap aktif di latar belakang meski dropdown tertutup. |
| **Footer (`no-print`)** | Menempel di dasar viewport (`mt-auto`). **Tenant:** `© 2026 <Platform> · <Nama Sekolah>` (kiri); tautan cepat (`Pengaturan`, `Langgananku` khusus admin) + 3 tombol legal + `v0.1.0` (kanan). **Super Admin:** `<Platform> Platform Console · v0.1.0` (kiri); indikator `Isolasi Data Platform Aktif` + 3 tombol legal (kanan). |
| **Responsivitas Konten** | Area konten utama responsif di semua ukuran layar (`w-full max-w-7xl mx-auto` dengan padding adaptif) dan tetap aman untuk mode cetak F4/Folio (`no-print`). |
| **3 Halaman Legal Publik** | Rute Bahasa Indonesia: `/syarat-ketentuan`, `/kebijakan-privasi`, `/keamanan-data` (publik, tanpa login). Tautan hadir di footer Tenant, Super Admin, dan Landing Page (`/`). |
| **Navigasi "Kembali" Legal** | Tautan dari footer dibuka di **tab baru** dengan `?from=<path-asal>`. Tombol **"Kembali"** menutup tab (`window.close()`) untuk kembali ke tab & halaman terakhir, dengan fallback navigasi aman ke `from` jika diblokir browser atau dibuka langsung. |
| **Isi & Kontak Legal** | Naskah pasal terstruktur di kode dengan Daftar Isi (TOC) dan paragraf **rata kiri-kanan (`text-justify`)**. Nama platform, logo, kontak (email, WhatsApp, alamat), dan **media sosial dinamis (bisa tambah/kurang)** dibaca dari database dan dapat diedit melalui `/admin/pengaturan`. |
| **Dokumentasi** | Memperbarui `docs/daftar-halaman.md` setelah implementasi selesai. |

---

## 2. Peta Perubahan File

### File Baru
- `db/migrations/2026-12-platform-contact-social.sql` — Skrip migrasi SQL idempoten penambahan kolom kontak & `social_links` pada `platform_settings`.
- `src/components/layout/navigation-config.ts` — Definisi 3 fase dokumen tenant, 2 grup menu super admin, dan resolver breadcrumb/judul halaman dinamis.
- `src/components/layout/UserMenuDropdown.tsx` — Dropdown profil pengguna di kanan navbar (avatar Google/inisial, info akun, `SessionMeter` + background expiry watcher, dan `LogoutConfirm`).
- `src/components/layout/Navbar.tsx` — Sticky topbar responsif (desktop & mobile) untuk Tenant dan Super Admin.
- `src/components/layout/Footer.tsx` — Footer responsif (`no-print`) untuk Tenant dan Super Admin dengan tombol 3 halaman legal.
- `src/components/layout/AppShell.tsx` — Wrapper client layout yang mengoordinasikan state `mobileOpen`, `collapsed` (mini-rail), Sidebar, Navbar, `<main>`, dan Footer.
- `src/components/legal/LegalBackButton.tsx` — Tombol "Kembali" pintar (`window.close()` + fallback aman ke `?from=`).
- `src/components/legal/LegalPageShell.tsx` — Tata letak profesional halaman legal (header brand, tombol Kembali, tab silang 3 dokumen legal, TOC sticky, konten `text-justify`, dan kartu Kontak & Media Sosial dinamis).
- `src/app/syarat-ketentuan/page.tsx` — Halaman publik **Syarat & Ketentuan (Term of Service)**.
- `src/app/kebijakan-privasi/page.tsx` — Halaman publik **Kebijakan Privasi (Privacy Policy)**.
- `src/app/keamanan-data/page.tsx` — Halaman publik **Keamanan Data (Data Safety)**.

### File Dimodifikasi
- `db/schema.sql` — Menambahkan kolom `support_email`, `support_whatsapp`, `support_address`, dan `social_links` pada tabel `platform_settings`.
- `src/lib/db/repositories/platform.ts` — Menambahkan tipe `SocialLinkItem`, memperluas `PlatformSettings`, `getPlatformSettings()`, dan `updatePlatformSettings()` (dengan penanganan kompatibel jika kolom belum ada).
- `src/app/admin/pengaturan/actions.ts` — Menambahkan server action `savePlatformContactAction` beserta revalidasi path terkait.
- `src/app/admin/pengaturan/PengaturanAdminClient.tsx` — Menambahkan kartu pengelolaan **Kontak & Media Sosial Platform** dengan fitur tambah/hapus item media sosial secara dinamis.
- `src/components/ui/Icons.tsx` — Menambahkan ikon navigasi & utilitas (chevron, collapse rail, arrow-left, external-link, plus, trash, mail, phone, map-pin, globe, shield-check, file-text, lock).
- `src/components/layout/Sidebar.tsx` — Refaktor total untuk mendukung tema Light (Tenant) vs Dark Slate (Super Admin), mini-rail desktop, grup menu collapsible, logo/nama platform dinamis, dan badge live pending.
- `src/app/app/layout.tsx` — Menggunakan `AppShell` mode `tenant`, memuat `getPlatformSettings()`, meneruskan `tenantState` dan `userImage`.
- `src/app/admin/layout.tsx` — Menggunakan `AppShell` mode `admin`, memuat `getPlatformSettings()` dan `getAdminOverviewStats()` (`pendingPayments`).
- `src/components/landing/CtaSections.tsx` — Menambahkan 3 tautan halaman legal pada footer Landing Page (`/`).
- `docs/daftar-halaman.md` — Mencatat 3 halaman legal baru dan memperbarui deskripsi layout & `/admin/pengaturan`.

*(Catatan: `src/components/layout/ProfileCard.tsx` dapat dipertahankan sementara atau dihapus bila tidak lagi direferensikan di tempat lain — akan diperiksa saat refaktor.)*

---

## 3. Rincian Rencana Implementasi per Fase

### Fase 1 — Database, Repository, & Pengaturan Kontak/Medsos Platform
**Tujuan:** Menyediakan penyimpanan kontak & daftar media sosial dinamis di database agar dapat dikelola Super Admin melalui `/admin/pengaturan`.

1. **Skema & Migrasi Database:**
   - Tambahkan kolom pada `platform_settings` di `db/schema.sql`:
     - `support_email text`
     - `support_whatsapp text`
     - `support_address text`
     - `social_links jsonb not null default '[]'::jsonb`
   - Buat file migrasi idempoten `db/migrations/2026-12-platform-contact-social.sql` menggunakan `alter table platform_settings add column if not exists ...` agar mudah dijalankan pada database Supabase/PostgreSQL yang sudah berjalan.
2. **Repository (`src/lib/db/repositories/platform.ts`):**
   - Definisikan tipe `SocialLinkItem`:
     ```ts
     export interface SocialLinkItem {
       id: string;
       platform: string; // mis. "facebook" | "instagram" | "youtube" | "tiktok" | "x" | "linkedin" | "telegram" | "website" | "other"
       label: string;    // label tampil, mis. "Instagram Resmi"
       url: string;      // https://...
     }
     ```
   - Perbarui `PlatformSettingsRow`, `PlatformSettings`, `mapSettingsRow`, dan `updatePlatformSettings`.
   - Sediakan helper normalisasi & fallback placeholder default (`support@bosapp.id`, contoh daftar media sosial) agar halaman legal tetap tampil rapi saat database belum diisi atau belum dimigrasi.
3. **Server Action & UI `/admin/pengaturan`:**
   - Tambah `savePlatformContactAction` di `src/app/admin/pengaturan/actions.ts` dengan validasi format email & URL (`http://` / `https://`) serta `revalidatePath` untuk `/admin/pengaturan`, `/`, `/app`, `/admin`, `/syarat-ketentuan`, `/kebijakan-privasi`, `/keamanan-data`.
   - Tambah kartu **"Kontak & Media Sosial Platform"** di `src/app/admin/pengaturan/PengaturanAdminClient.tsx`:
     - Input Email Dukungan, WhatsApp/Telepon, dan Alamat/Domisili.
     - Bagian **Media Sosial** dinamis: tombol **`+ Tambah Media Sosial`**, tiap baris berisi pilihan Platform (dropdown preset + *Lainnya*), Label, URL, dan tombol Hapus baris.

**Kriteria Selesai Fase 1:**
- [ ] `db/schema.sql` dan file migrasi valid & idempoten.
- [ ] Super Admin dapat menambah, mengubah, menghapus media sosial serta menyimpan kontak di `/admin/pengaturan`.

---

### Fase 2 — Sistem Navigasi & Komponen Layout (`Sidebar`, `Navbar`, `Footer`, `AppShell`)
**Tujuan:** Membangun kerangka navigasi profesional, modern, responsif, dan konsisten untuk Tenant dan Super Admin.

1. **Konfigurasi Navigasi & Breadcrumb (`src/components/layout/navigation-config.ts`):**
   - **Tenant — 3 Fase Dokumen:**
     1. *Pemesanan & Penawaran*: `SuratPesanan`, `SuratPenawaran`
     2. *Negosiasi & Persetujuan*: `SuratPermintaanPenurunanHarga`, `BeritaAcaraKlarifikasiNegosiasiHarga`, `SuratPenawaranHargaRevisi`, `SuratPersetujuanPemesanan`
     3. *Penagihan & Serah Terima*: `SuratTagihan`, `BeritaAcaraSerahTerima`, `Kuitansi`, `SuratTandaTerima`
   - **Super Admin — 2 Grup Menu:**
     1. *Operasional & Tenant*: `Daftar Tenant` (`/admin/tenant`), `Verifikasi Pembayaran` (`/admin/pembayaran`, dengan flag `showPendingBadge: true`), `Penyesuaian Manual` (`/admin/penyesuaian`)
     2. *Katalog & Platform*: `Katalog Paket` (`/admin/paket`), `Harga Kuota` (`/admin/kuota`), `Pengaturan Platform` (`/admin/pengaturan`)
   - **Resolver Breadcrumb & Judul Halaman:** Memetakan seluruh rute statis dan dinamis (termasuk `/app/dokumen/[type]`, `/baru`, `/[id]`, `/[id]/sunting`) menjadi array breadcrumb `{ label, href? }[]` dan judul halaman ringkas untuk mobile.

2. **User Menu Dropdown (`src/components/layout/UserMenuDropdown.tsx`):**
   - Trigger di kanan navbar menampilkan avatar (`userImage` dari Google jika tersedia, fallback inisial dengan gradien) + indikator titik status sesi + nama & peran (pada layar `sm+`).
   - Popover dropdown menampilkan identitas lengkap (nama, email, badge peran), `SessionMeter`, serta tombol **Keluar** (membuka `LogoutConfirm`).
   - **Keamanan sesi:** Timer pemantau kedaluwarsa (`expiresAtIso`) tetap berjalan di level `UserMenuDropdown` meskipun popover sedang tertutup, sehingga auto-redirect ke `/masuk?reason=expired` tetap bekerja identik seperti sebelumnya.
   - Mendukung tutup via klik di luar area dan tombol `Escape`.

3. **Sidebar (`src/components/layout/Sidebar.tsx`):**
   - **Brand Header:** Menampilkan logo dari `logoUrl` (fallback lencana inisial `BA`) + `platformName` + subjudul (`schoolName` untuk tenant / `"Platform Console"` untuk super admin).
   - **Mode Tema:**
     - `mode="tenant"`: Latar putih/translusen (`bg-white/95`), border `neutral-200/80`, aksen aktif `primary-light` / `primary-700`.
     - `mode="admin"`: Latar Dark Slate (`bg-slate-900 text-slate-100`), border `slate-800`, item hover `slate-800/80`, item aktif `bg-indigo-500/20 text-white border-l` dengan indikator gradien indigo-sky.
   - **Desktop Mini-Rail (`w-64` ↔ `w-[72px]`):**
     - State tersimpan di `localStorage` (`bosapp.sidebar.collapsed`), diinisialisasi aman setelah *mount* agar bebas *hydration mismatch*.
     - Saat ciut: grup tampil sebagai pemisah horizontal halus; tiap menu menampilkan ikon terpusat + `title`/tooltip + indikator titik/angka mini (termasuk dot/badge kecil pada *Verifikasi Pembayaran* jika `pendingPayments > 0`).
   - **Grup Collapsible:** Default semua grup **terbuka** (`true`), dilengkapi ikon chevron berotasi halus & transisi.
   - **Mobile Drawer (`< md`):** Off-canvas slide-in dengan backdrop blur. Khusus `tenant` + `school_admin`, menampilkan **Status Pill** langganan di bagian atas drawer agar mudah dilihat di layar kecil.

4. **Navbar (`src/components/layout/Navbar.tsx`):**
   - Sticky di atas area konten (`sticky top-0 z-30 h-16 no-print bg-white/85 backdrop-blur-md border-b border-neutral-200/80`).
   - **Kiri:**
     - Mobile (`< md`): tombol hamburger membuka drawer + judul halaman aktif.
     - Desktop (`md+`): tombol toggle mini-rail sidebar + **Breadcrumb Dinamis** yang dapat diklik.
   - **Kanan:**
     - **Status Pill Tenant** (hanya tampil jika `mode === "tenant"` dan `role === "school_admin"` — disembunyikan untuk `school_staff`): menampilkan status efektif (`Aktif`, `Trial · X hari`, `Kadaluarsa`, `Ditangguhkan`) dengan warna semantik dan tautan langsung ke `/app/langgananku`.
     - **UserMenuDropdown**.

5. **Footer (`src/components/layout/Footer.tsx`):**
   - `mt-auto no-print border-t border-neutral-200/80 bg-white/70 backdrop-blur-sm`.
   - **Mode Tenant:**
     - Kiri: `© 2026 <platformName> · <schoolName>`.
     - Kanan: Tautan cepat `Pengaturan` & `Langgananku` (khusus `school_admin`), 3 tombol/tautan legal (`Syarat & Ketentuan`, `Kebijakan Privasi`, `Keamanan Data`), serta versi `v0.1.0`.
   - **Mode Super Admin:**
     - Kiri: `<platformName> Platform Console · v0.1.0`.
     - Kanan: Indikator badge halus `Isolasi Data Platform Aktif` + 3 tombol/tautan legal.
   - Setiap tautan legal otomatis menyertakan `?from=${encodeURIComponent(pathname)}` dan membuka di tab baru (`target="_blank"` tanpa `noopener` pada origin yang sama agar `window.close()` bekerja mulus).

6. **AppShell (`src/components/layout/AppShell.tsx`):**
   - Mengelola state `mobileOpen` dan `collapsed` secara terpusat.
   - Struktur flex responsif:
     ```tsx
     <div className="min-h-screen flex bg-transparent">
       <Sidebar ... />
       <div className="flex-1 min-w-0 flex flex-col min-h-screen">
         <Navbar ... />
         <main id="app-view" className="flex-1 w-full min-w-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8">
           <div className="w-full max-w-7xl mx-auto">{children}</div>
         </main>
         <Footer ... />
       </div>
     </div>
     ```

**Kriteria Selesai Fase 2:**
- [ ] Sidebar Tenant (Light) dan Super Admin (Dark Slate) mendukung mini-rail & grup collapsible.
- [ ] Navbar menampilkan breadcrumb dinamis, status pill (`school_admin` saja), dan dropdown profil + `SessionMeter`.
- [ ] Footer tampil rapi di dasar halaman, responsif, dan tersembunyi saat print (`no-print`).

---

### Fase 3 — Integrasi pada Layout Tenant & Super Admin
**Tujuan:** Menyambungkan data server (`platformSettings`, `tenantState`, `pendingPayments`, `docCounts`) ke `AppShell`.

1. **`src/app/app/layout.tsx`:**
   - Ambil `getPlatformSettings()` (dengan `.catch(() => null)` agar tangguh) secara paralel bersama `getDashboardSummary(...)`.
   - Teruskan `platformName`, `logoUrl`, `userImage: ctx.user.image`, `tenantState: ctx.tenantState`, `schoolName: ctx.schoolName`, dan `docCounts` ke `AppShell`.
   - Pastikan `TenantStatusModal` tetap terpasang saat `ctx.tenantState?.isReadOnly`.
2. **`src/app/admin/layout.tsx`:**
   - Ambil `getPlatformSettings()` dan `getAdminOverviewStats()` secara paralel (dengan `.catch(() => null)`).
   - Teruskan `platformName`, `logoUrl`, `userImage: ctx.user.image`, dan `pendingPayments: stats?.pendingPayments ?? 0` ke `AppShell`.

**Kriteria Selesai Fase 3:**
- [ ] Perubahan nama/logo platform di `/admin/pengaturan` langsung tercermin di Sidebar & Footer Tenant maupun Super Admin.
- [ ] Badge angka *pending* di menu *Verifikasi Pembayaran* Super Admin menampilkan jumlah aktual secara dinamis.

---

### Fase 4 — 3 Halaman Legal Publik & Pembaruan Footer Landing Page
**Tujuan:** Menyediakan 3 halaman legal profesional yang dapat diakses publik maupun dari footer aplikasi dengan navigasi "Kembali" yang intuitif.

1. **Tombol "Kembali" Pintar (`src/components/legal/LegalBackButton.tsx`):**
   - Menerima `from` dari `searchParams`.
   - Validasi keamanan `from`: hanya izinkan path internal yang diawali `/` dan bukan `//` (mencegah *open redirect*).
   - Saat diklik:
     1. Jika `window.opener && !window.opener.closed`, panggil `window.opener.focus()` lalu `window.close()` sehingga pengguna langsung kembali ke tab sebelumnya pada halaman terakhir yang dibuka.
     2. Jika tab tidak tertutup (mis. dibuka langsung dari bookmark atau diblokir browser), arahkan ke `safeFrom` (atau fallback `/` / `router.back()`).
2. **Kerangka Halaman Legal (`src/components/legal/LegalPageShell.tsx`):**
   - Header sticky dengan logo + nama platform, tab navigasi cepat antar 3 halaman legal (*Syarat & Ketentuan*, *Kebijakan Privasi*, *Keamanan Data*), dan tombol **Kembali**.
   - Hero banner ringkas (judul dokumen, subjudul, tanggal pembaruan terakhir).
   - Tata letak 2 kolom responsif di desktop (`Daftar Isi / TOC` sticky di kiri + isi pasal di kanan; 1 kolom di mobile).
   - Seluruh paragraf isi menggunakan **`text-justify leading-relaxed`** agar rapi dan mudah dibaca layaknya dokumen resmi.
   - Kartu **Kontak & Media Sosial Resmi** di bagian bawah yang merender `supportEmail`, `supportWhatsapp`, `supportAddress`, dan daftar dinamis `socialLinks` dari `platform_settings` (dengan fallback placeholder rapi bila belum diisi).
3. **3 Rute Halaman Publik:**
   - `src/app/syarat-ketentuan/page.tsx` (**Syarat & Ketentuan / Term of Service**): ruang lingkup layanan SaaS SPJ BOS, pendaftaran & akun Google, masa trial & langganan berbayar, kuota kirim email & saldo, hak dan kewajiban sekolah/madrasah, larangan penyalahgunaan, pembatasan tanggung jawab, penghentian/penangguhan, dan hukum yang berlaku.
   - `src/app/kebijakan-privasi/page.tsx` (**Kebijakan Privasi / Privacy Policy**): jenis data yang dikumpulkan (identitas akun Google, profil sekolah, metadata pembayaran, dokumen SPJ), tujuan pemrosesan, dasar hukum & keselarasan **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**, pembagian data pihak ketiga terbatas, retensi & penghapusan data, hak subjek data, serta kontak privasi.
   - `src/app/keamanan-data/page.tsx` (**Keamanan Data / Data Safety**): arsitektur isolasi multi-tenant PostgreSQL dengan *Row Level Security (RLS)*, kebijakan **Zero-Access Super Admin** terhadap tabel dokumen SPJ sekolah, autentikasi Google OAuth (Better Auth) & sesi berbatas waktu, keamanan unggahan berkas & transmisi terenkripsi (TLS/HTTPS), audit log penyesuaian manual, serta prosedur pelaporan insiden keamanan.
4. **Footer Landing Page (`src/components/landing/CtaSections.tsx`):**
   - Tambahkan tautan ke `/syarat-ketentuan`, `/kebijakan-privasi`, dan `/keamanan-data` di footer Landing Page agar konsisten di seluruh aplikasi.

**Kriteria Selesai Fase 4:**
- [ ] Ketiga halaman dapat diakses tanpa login, responsif, rata kiri-kanan (`text-justify`), dan memuat kontak/media sosial dari DB.
- [ ] Klik dari footer Tenant/Super Admin membuka tab baru dan tombol "Kembali" mengembalikan pengguna ke tab & halaman terakhir.

---

### Fase 5 — Pembaruan Dokumentasi
**Tujuan:** Menjaga dokumentasi aplikasi tetap sinkron dengan implementasi aktual.

1. Perbarui `docs/daftar-halaman.md`:
   - Tambahkan 3 halaman publik baru (`/syarat-ketentuan`, `/kebijakan-privasi`, `/keamanan-data`) pada kategori **Area Publik & Autentikasi** (total 7 halaman publik, total keseluruhan **22 rute `page.tsx`**).
   - Perbarui catatan deskripsi layout (`/app/layout.tsx`, `/admin/layout.tsx`) dan halaman `/admin/pengaturan` (tambahan pengelolaan kontak & media sosial dinamis).

---

### Fase 6 — Verifikasi, Pengujian & Checklist UAT
**Tujuan:** Memastikan tidak ada regresi pada tipe TypeScript, lint, unit test, build produksi, maupun fungsionalitas cetak.

1. **Pemeriksaan Otomatis:**
   - `npm run typecheck` — 0 error TypeScript.
   - `npm run lint` — 0 error ESLint.
   - `npm run test` — seluruh unit test lulus.
   - `npm run build` — build produksi Next.js sukses tanpa error.
2. **Checklist Verifikasi Manual:**
   - [ ] **Tenant (`school_admin`):** Sidebar Light, 3 fase dokumen terbuka default & bisa di-collapse/expand, grup Sistem & Akun tampil, mini-rail tersimpan saat reload, Status Pill di navbar kliknya ke `/app/langgananku`, User Dropdown menampilkan `SessionMeter` & Logout.
   - [ ] **Tenant (`school_staff`):** Grup Sistem & Akun dan Status Pill di navbar tersembunyi, tautan cepat admin di footer tersembunyi.
   - [ ] **Super Admin:** Sidebar Dark Slate kontras, 2 grup menu collapsible terbuka default, badge live angka *pending* muncul di menu *Verifikasi Pembayaran*, indikator *Isolasi Data Platform Aktif* tampil di footer.
   - [ ] **Mobile (`< 768px`):** Navbar ringkas (menu + judul halaman + avatar), drawer slide-in lancar, Status Pill terlihat di dalam drawer khusus `school_admin`, footer menumpuk rapi.
   - [ ] **Cetak Dokumen (`@media print`):** Sidebar, Navbar, dan Footer tidak ikut tercetak pada pratinjau cetak F4/Folio.
   - [ ] **Halaman Legal & Pengaturan:** Tambah/hapus media sosial di `/admin/pengaturan` langsung tampil di `/syarat-ketentuan`, `/kebijakan-privasi`, dan `/keamanan-data`; teks rata kiri-kanan; tombol "Kembali" bekerja pada tab baru maupun akses langsung.

---

## 4. Risiko Teknis & Mitigasi

| Risiko | Mitigasi |
| --- | --- |
| *Hydration mismatch* saat membaca state mini-rail dari `localStorage` | Inisialisasi state `collapsed` ke `false` saat SSR, lalu sinkronkan dari `localStorage` di dalam `useEffect` setelah *mount*. |
| Auto-logout sesi gagal jika `SessionMeter` hanya di-mount saat dropdown terbuka | Jalankan interval pemantau `expiresAtIso` di `UserMenuDropdown` secara persisten meski dropdown tertutup. |
| Kolom baru `platform_settings` belum dimigrasi pada DB yang sedang berjalan | Buat `getPlatformSettings()` aman saat kolom belum ada (fallback default) dan sediakan skrip SQL migrasi idempoten di `db/migrations/`. |
| Potensi *Open Redirect* pada query `?from=` di halaman legal | Validasi ketat: hanya terima path yang dimulai dengan `/` tunggal (`/^\/(?!\/)/`) dan tidak mengandung protokol eksternal. |
| Pengaturan `window.close()` diblokir browser pada tab yang dibuka manual | Implementasikan mekanisme dua lapis: coba `window.opener?.focus()` + `window.close()`, lalu fallback otomatis ke `router.push(safeFrom)`. |

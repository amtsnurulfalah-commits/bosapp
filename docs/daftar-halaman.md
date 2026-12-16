# Daftar Lengkap Semua Halaman Aplikasi BOSAPP

Dokumen ini memuat daftar **seluruh halaman** yang ada pada aplikasi BOSAPP tanpa terkecuali, berdasarkan struktur App Router Next.js di direktori `src/app/`.

## Ringkasan Jumlah Halaman

| Kategori | Jumlah Rute `page.tsx` | Keterangan |
| --- | :---: | --- |
| Area Publik, Legal & Autentikasi | 7 | Beranda, 3 halaman legal publik, & 3 proses masuk/pendaftaran |
| Area Aplikasi Tenant (`/app/*`) | 8 | 4 rute statis + 4 rute dinamis dokumen (masing-masing melayani 10 tipe dokumen SPJ) |
| Area Super Admin (`/admin/*`) | 7 | Panel administrasi platform (terisolasi dari data dokumen sekolah) |
| **Total Rute `page.tsx`** | **22** | **Setara 58 halaman konkret** jika 4 rute dinamis dokumen dijabarkan ke 10 tipe dokumen SPJ |

---

## 1. Area Publik, Legal & Autentikasi (7 Halaman)

| No | Rute | Nama Halaman | File Sumber | Akses / Peran | Deskripsi & Fungsi Utama |
| :---: | --- | --- | --- | --- | --- |
| 1 | `/` | Beranda (Landing Page) | `src/app/page.tsx` | Publik (semua pengunjung) | Menampilkan Hero, gambaran 10 dokumen SPJ, alur rantai pengadaan, daftar paket harga dari database (dengan fallback), tentang aplikasi, fitur unggulan, FAQ, CTA, serta footer yang memuat tautan ke 3 halaman legal publik. Menyesuaikan tombol navigasi jika pengguna sudah masuk. |
| 2 | `/masuk` | Masuk (Login) | `src/app/masuk/page.tsx` | Publik | Halaman login menggunakan akun Google (`GoogleSignInButton`). Mendukung query `?reason=` (`expired`, `auth`, `disabled`, `tenant_inactive`) untuk menampilkan banner peringatan dan `?next=` untuk pengalihan setelah login. |
| 3 | `/daftar` | Daftar Sekolah / Madrasah | `src/app/daftar/page.tsx` | Publik / Pengguna Google tanpa tenant | Pendaftaran satuan pendidikan baru beserta aktivasi otomatis trial gratis 7 hari. Jika belum login, menampilkan tombol masuk Google; jika sudah login dan belum punya tenant, menampilkan formulir `RegisterTenantForm`. Mengalihkan ke `/admin` jika Super Admin atau `/app/dashboard` jika sudah tergabung di sekolah. |
| 4 | `/bergabung` | Belum Tergabung Sekolah | `src/app/bergabung/page.tsx` | Pengguna terautentikasi tanpa keanggotaan | Halaman informasi bagi akun Google yang sudah masuk tetapi belum terdaftar di sekolah mana pun maupun memiliki undangan aktif. Menyediakan tautan ke `/daftar` dan tombol keluar (`SignOutButton`). |
| 5 | `/syarat-ketentuan` | Syarat & Ketentuan (Term of Service) | `src/app/syarat-ketentuan/page.tsx` | Publik (semua pengunjung) | Halaman legal publik yang memuat syarat & ketentuan penggunaan platform (rata kiri-kanan, Daftar Isi sticky, tab navigasi silang 3 dokumen legal, tombol Kembali pintar ke tab/halaman asal `?from=`, serta kartu kontak & media sosial dinamis dari database). |
| 6 | `/kebijakan-privasi` | Kebijakan Privasi (Privacy Policy) | `src/app/kebijakan-privasi/page.tsx` | Publik (semua pengunjung) | Halaman legal publik mengenai pengumpulan, pemrosesan, retensi, dan hak subjek data pribadi yang selaras dengan UU PDP No. 27 Tahun 2022, lengkap dengan kontak & media sosial resmi dari database. |
| 7 | `/keamanan-data` | Keamanan Data (Data Safety) | `src/app/keamanan-data/page.tsx` | Publik (semua pengunjung) | Halaman legal publik yang memaparkan arsitektur isolasi multi-tenant PostgreSQL RLS, kebijakan zero-access Super Admin terhadap dokumen SPJ sekolah, autentikasi Google OAuth, keamanan unggahan, dan pelaporan insiden. |

---

## 2. Area Aplikasi Tenant / Sekolah (`/app/*`) (8 Rute Halaman)

Seluruh halaman di bawah `/app/*` dibungkus oleh layout `src/app/app/layout.tsx` (memuat `AppShell` mode tenant yang mencakup `Sidebar` Light *collapsible mini-rail* dengan 3 fase dokumen, sticky `Navbar` dengan breadcrumb dinamis, status pill khusus `school_admin`, & `UserMenuDropdown` + `SessionMeter`, `Footer` dengan tautan cepat & 3 halaman legal, `QueryProvider`, serta `TenantStatusModal` saat status tenant `expired` atau `suspended`) dan dilindungi oleh `src/middleware.ts` serta `requireTenantSession()`.

| No | Rute | Nama Halaman | File Sumber | Akses / Peran | Deskripsi & Fungsi Utama |
| :---: | --- | --- | --- | --- | --- |
| 8 | `/app/dashboard` | Dashboard Tenant | `src/app/app/dashboard/page.tsx` | `school_admin`, `school_staff` | Menampilkan hero banner tahun anggaran aktif, kartu status langganan/trial & sisa kuota cetak trial, ringkasan jumlah dokumen untuk 10 tipe SPJ + kartu total dokumen, serta bagian Aksi Cepat untuk membuat dokumen baru (disembunyikan saat mode hanya-baca). |
| 9 | `/app/dokumen/[type]` | Daftar Dokumen SPJ | `src/app/app/dokumen/[type]/page.tsx` | `school_admin`, `school_staff` | Menampilkan daftar dokumen berdasarkan tipe `[type]` dengan pencarian (`?q=`), filter rentang tanggal (`?dari=`, `?sampai=`), paginasi (`?page=`), indikator alur kerja (khusus `SuratPesanan`), tombol `+ Buat Baru`, dan aksi hapus (khusus `school_admin`). Tipe tidak valid dialihkan ke `/app/dashboard`. |
| 10 | `/app/dokumen/[type]/baru` | Buat Dokumen Baru | `src/app/app/dokumen/[type]/baru/page.tsx` | `school_admin`, `school_staff` | Formulir pembuatan dokumen SPJ baru (`DocumentForm` mode `create`) lengkap dengan daftar penyedia/supplier dan dukungan autofill rantai melalui query `?ref=<sourceType>:<sourceId>`. Nomor dokumen diterbitkan otomatis permanen saat disimpan. |
| 11 | `/app/dokumen/[type]/[id]` | Pratinjau & Cetak Dokumen | `src/app/app/dokumen/[type]/[id]/page.tsx` | `school_admin`, `school_staff` | Menampilkan pratinjau dokumen siap cetak F4/Folio (lanskap untuk `SuratTandaTerima`), tombol Kembali, Edit, Cetak Tunggal / Cetak Paket (`PrintController`, paket untuk `Kuitansi` & `SuratPesanan`), Kirim Email / Paket Email (`SendEmailDialog`), `WorkflowStrip` (khusus `SuratPesanan`), dan panel dokumen terkait (`RelatedPanel`). |
| 12 | `/app/dokumen/[type]/[id]/sunting` | Sunting Dokumen | `src/app/app/dokumen/[type]/[id]/sunting/page.tsx` | `school_admin`, `school_staff` | Formulir pengubahan isi dokumen yang sudah ada (`DocumentForm` mode `edit`) tanpa mengubah nomor dokumen permanennya. |
| 13 | `/app/pengaturan` | Pengaturan Sekolah | `src/app/app/pengaturan/page.tsx` | Khusus `school_admin` | Mengelola profil satuan pendidikan (`ProfileSection`), pengaturan KOP surat & logo kiri/kanan (`KopSection`), serta template format penomoran otomatis untuk seluruh 10 tipe dokumen (`NumberingSection`). |
| 14 | `/app/pengguna` | Manajemen Pengguna | `src/app/app/pengguna/page.tsx` | Khusus `school_admin` | Menampilkan kuota slot akun paket terpakai, tombol undang pengguna baru (`InviteDialog`), tabel daftar anggota aktif/nonaktif (`MembersTable`), dan tabel riwayat/status undangan (`InvitationsTable`). |
| 15 | `/app/langgananku` | Langgananku | `src/app/app/langgananku/page.tsx` | Khusus `school_admin` | Mengelola kuota kirim email & pembelian kuota add-on (`QuotaAddonSection`), pembelian/perpanjangan paket langganan, topup saldo, pembayaran via transfer bank/QRIS, unggah bukti bayar, pembatalan pengajuan, riwayat mutasi saldo, dan unduhan invoice PDF (`LangganankuClient`). |

### Penjabaran 10 Tipe Dokumen pada Rute Dinamis `/app/dokumen/[type]`

Nilai parameter `[type]` yang sah didefinisikan di `src/lib/documents/types.ts` (`TYPE_ORDER`). Ke-10 tipe berikut berlaku untuk rute daftar (`/app/dokumen/[type]`), buat baru (`/app/dokumen/[type]/baru`), pratinjau (`/app/dokumen/[type]/[id]`), dan sunting (`/app/dokumen/[type]/[id]/sunting`):

| No | Slug `[type]` | Kode | Nama Lengkap Dokumen | Dokumen Penyedia |
| :---: | --- | :---: | --- | :---: |
| 1 | `SuratPesanan` | `SPn` | Surat Pesanan | Tidak |
| 2 | `SuratPenawaran` | `SP` | Surat Penawaran | Ya |
| 3 | `SuratPermintaanPenurunanHarga` | `SPPH` | Surat Permintaan Penurunan Harga | Tidak |
| 4 | `BeritaAcaraKlarifikasiNegosiasiHarga` | `BAKNH` | Berita Acara Klarifikasi & Negosiasi Harga | Tidak |
| 5 | `SuratPenawaranHargaRevisi` | `SPHR` | Surat Penawaran Harga (Revisi) | Ya |
| 6 | `SuratPersetujuanPemesanan` | `SPP` | Surat Persetujuan Pemesanan | Tidak |
| 7 | `SuratTagihan` | `ST` | Surat Tagihan | Ya |
| 8 | `BeritaAcaraSerahTerima` | `BA` | Berita Acara Serah Terima | Tidak |
| 9 | `Kuitansi` | `KW` | Kuitansi | Tidak |
| 10 | `SuratTandaTerima` | `STT` | Surat Tanda Terima | Tidak |

---

## 3. Area Super Admin Platform (`/admin/*`) (7 Halaman)

Seluruh halaman di bawah `/admin/*` dibungkus oleh layout `src/app/admin/layout.tsx` (memuat `AppShell` mode admin dengan `Sidebar` Dark Slate *collapsible mini-rail*, 2 grup menu *collapsible*, badge live pembayaran pending, sticky `Navbar` dengan breadcrumb dinamis & `UserMenuDropdown`, serta `Footer` berindikator isolasi data platform + 3 tautan legal) dan dilindungi oleh `src/middleware.ts` serta `requireSuperAdmin()`.

| No | Rute | Nama Halaman | File Sumber | Akses / Peran | Deskripsi & Fungsi Utama |
| :---: | --- | --- | --- | --- | --- |
| 16 | `/admin` | Dashboard Super Admin | `src/app/admin/page.tsx` | Khusus `super_admin` | Menampilkan ringkasan statistik platform: total tenant (aktif & trial), tenant kadaluarsa/suspend, dan jumlah pembayaran menunggu verifikasi (tanpa akses ke dokumen sekolah). |
| 17 | `/admin/paket` | Katalog Paket | `src/app/admin/paket/page.tsx` | Khusus `super_admin` | Mengelola katalog paket langganan (`PaketAdminClient`) yang langsung tercermin di Landing Page dan halaman Langgananku. |
| 18 | `/admin/pembayaran` | Verifikasi Pembayaran | `src/app/admin/pembayaran/page.tsx` | Khusus `super_admin` | Memantau dan memverifikasi pengajuan pembayaran paket, topup, dan kuota add-on (`PembayaranAdminClient`). Mendukung filter `?status=` dan pencarian `?q=` (nomor invoice atau nama sekolah), pratinjau bukti bayar, persetujuan nominal presisi, serta penolakan dengan alasan. |
| 19 | `/admin/tenant` | Daftar Tenant | `src/app/admin/tenant/page.tsx` | Khusus `super_admin` | Menampilkan daftar satuan pendidikan terdaftar beserta NPSN, status, saldo topup & saldo kode unik, serta aksi suspend atau pulihkan tenant (`TenantAdminClient`). |
| 20 | `/admin/penyesuaian` | Penyesuaian Manual | `src/app/admin/penyesuaian/page.tsx` | Khusus `super_admin` | Melakukan penyesuaian manual langganan dan saldo tenant yang tercatat pada log audit `manual_adjustments` dan mutasi saldo (`PenyesuaianAdminClient`). |
| 21 | `/admin/kuota` | Harga Kuota Add-On | `src/app/admin/kuota/page.tsx` | Khusus `super_admin` | Mengatur tarif per kirim untuk kuota add-on dokumen tunggal dan paket dokumen secara terpisah (`KuotaAdminClient`). |
| 22 | `/admin/pengaturan` | Pengaturan Platform | `src/app/admin/pengaturan/page.tsx` | Khusus `super_admin` | Mengelola identitas platform BOSAPP, logo, gambar QRIS, daftar rekening bank aktif/nonaktif, konfigurasi biaya layanan (fee tetap & persentase), harga add-on kuota, serta kontak dukungan & daftar media sosial dinamis untuk halaman legal (`PengaturanAdminClient`). |

---

## Catatan Pelengkap (Layout & API Route)

Selain 22 halaman UI (`page.tsx`) di atas, aplikasi memiliki file struktur rute berikut:

- **Layout (`layout.tsx`):**
  - `src/app/layout.tsx` — Root layout global (font, metadata, `ToastHost`).
  - `src/app/app/layout.tsx` — Layout area tenant (`/app/*`).
  - `src/app/admin/layout.tsx` — Layout area Super Admin (`/admin/*`).
- **API Route Handlers (`route.ts`, bukan halaman UI):**
  - `/api/auth/[...all]` (`src/app/api/auth/[...all]/route.ts`) — Endpoint autentikasi Better Auth.
  - `/api/print` (`src/app/api/print/route.ts`) — Endpoint pencatatan & validasi cetak dokumen/paket.
  - `/api/invoices/[submissionId]` (`src/app/api/invoices/[submissionId]/route.ts`) — Endpoint unduh PDF invoice pembayaran.

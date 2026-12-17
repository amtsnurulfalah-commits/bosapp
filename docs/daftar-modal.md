# Daftar Lengkap Semua Modal Aplikasi BOSAPP

Dokumen ini memuat daftar **seluruh modal / dialog** yang ada pada aplikasi BOSAPP tanpa terkecuali, termasuk komponen modal dasar (*primitives*) dan seluruh modal fungsional di setiap halaman.

## Ringkasan

- **Komponen Dasar (Reusable Primitives):** 2 komponen (`Modal` dan `ConfirmModal`)
- **Total Modal Fungsional Unik:** 12 modal
  - Area Global / Sesi: 2 modal
  - Area Dokumen (`/app/dokumen/*`): 2 modal
  - Area Manajemen Pengguna (`/app/pengguna`): 3 modal
  - Area Langgananku (`/app/langgananku`): 1 modal
  - Area Super Admin (`/admin/*`): 4 modal
- **Dialog Bawaan Browser (`window.alert` / `window.confirm` / `window.prompt`):** 0 (tidak digunakan di seluruh aplikasi).

---

## 1. Komponen Dasar Modal (UI Primitives)

Seluruh modal fungsional di BOSAPP dibangun di atas dua komponen dasar berikut:

| No | Komponen | File Sumber | Deskripsi & Perilaku |
| :---: | --- | --- | --- |
| 1 | `Modal` | `src/components/ui/Modal.tsx` | Komponen dialog modal dasar dengan `role="dialog"` dan `aria-modal="true"`. Dilengkapi *focus trap* (`Tab` / `Shift+Tab`), penutupan dengan tombol `Escape`, penutupan klik backdrop opsional (`closeOnBackdrop`, default `true`), penguncian scroll body, pengembalian fokus ke elemen sebelumnya saat ditutup, serta mekanisme penjaga agar hanya satu modal yang aktif dalam satu waktu. |
| 2 | `ConfirmModal` | `src/components/ui/ConfirmModal.tsx` | Wrapper di atas `Modal` untuk dialog konfirmasi standar. Menampilkan ikon informasi atau peringatan (`danger`), judul, pesan, konten tambahan (`children`), serta tombol aksi `Batal` dan konfirmasi (dengan dukungan state `loading`). |
| 3 | `ImageLightbox` | `src/components/ui/ImageLightbox.tsx` | Dialog pratinjau gambar layar penuh (`role="dialog"`, `aria-modal="true"`, `z-[70]`, `no-print`) dengan mode *view-only* + kontrol zoom (`50%`–`300%`, *double-click* zoom, drag/pan saat diperbesar), penutupan via `Escape` / klik luar, penguncian scroll body, dan fallback aman jika gambar gagal dimuat. Dipakai untuk pratinjau Logo & QRIS di Pengaturan Admin, QRIS & Bukti Bayar di Langgananku, Logo KOP di Pengaturan Sekolah & Pratinjau Dokumen, serta Bukti Bayar di `/admin/pembayaran` (dikecualikan untuk foto profil Google & logo navigasi brand). |

---

## 2. Daftar Semua Modal Fungsional (12 Modal)

### A. Modal Global / Sesi (Lintas Halaman)

#### 1. Modal Konfirmasi Keluar (`LogoutConfirm`)
- **Komponen / File:** `LogoutConfirm` (`src/components/session/LogoutConfirm.tsx`), dipasang di `ProfileCard` (`src/components/layout/ProfileCard.tsx`)
- **Basis:** `ConfirmModal` (`danger = true`)
- **Lokasi Tampil:** Seluruh halaman `/app/*` dan `/admin/*` (melalui `Sidebar`)
- **Akses / Peran:** `school_admin`, `school_staff`, `super_admin`
- **Pemicu:** Klik tombol ikon **Keluar** pada kartu profil pengguna di sidebar.
- **Judul:** `Keluar dari aplikasi?`
- **Isi & Aksi:**
  - Pesan pengingat agar seluruh perubahan dokumen/pengaturan sudah tersimpan.
  - Kartu ringkasan pengguna (inisial avatar, nama lengkap, label peran, dan hitungan mundur sisa waktu sesi secara *real-time*).
  - Tombol `Batal` dan `Ya, Keluar` (menjalankan `authClient.signOut()` lalu mengarahkan ke `/masuk`).

#### 2. Modal Status Tenant Tidak Aktif / Hanya-Baca (`TenantStatusModal`)
- **Komponen / File:** `TenantStatusModal` (`src/components/session/TenantStatusModal.tsx`), dipasang di `src/app/app/layout.tsx`
- **Basis:** `Modal`
- **Lokasi Tampil:** Seluruh halaman `/app/*` saat `ctx.tenantState?.isReadOnly` bernilai `true`
- **Akses / Peran:** `school_admin` (tenant dengan status `expired` atau `suspended`)
- **Pemicu:** Muncul otomatis saat halaman area tenant dimuat ketika status tenant `expired` (Kadaluarsa) atau `suspended` (Ditangguhkan).
- **Judul:**
  - Jika `suspended`: `Akun Sekolah Sedang Ditangguhkan`
  - Jika `expired`: `Masa Langganan / Trial Telah Berakhir`
- **Isi & Aksi:**
  - Penjelasan status mode hanya-baca (`reasonMessage` atau pesan bawaan bahwa simpan, cetak, dan kirim email terkunci sementara).
  - Tombol `Lihat Dokumen (Hanya-Baca)` untuk menutup modal.
  - Tombol `Buka Langgananku` (tautan ke `/app/langgananku`, hanya ditampilkan saat status `expired` dan disembunyikan saat `suspended`).

---

### B. Modal di Area Dokumen (`/app/dokumen/*`)

#### 3. Modal Konfirmasi Hapus Dokumen
- **Komponen / File:** Inline `ConfirmModal` di `DocumentList` (`src/components/documents/DocumentList.tsx`)
- **Basis:** `ConfirmModal` (`danger = true`)
- **Lokasi Tampil:** `/app/dokumen/[type]` (berlaku untuk seluruh 10 tipe dokumen SPJ)
- **Akses / Peran:** Khusus `school_admin` (dan tidak sedang `isReadOnly`)
- **Pemicu:** Klik tombol **Hapus** pada baris/kartu dokumen di daftar dokumen.
- **Judul:** `Hapus dokumen ini?`
- **Isi & Aksi:**
  - Peringatan bahwa dokumen `{documentNumber}` akan dihapus permanen dan nomor dokumen tidak akan dipakai ulang oleh dokumen baru.
  - Tombol `Batal` dan `Ya, Hapus`.

#### 4. Modal Kirim Dokumen / Paket Dokumen ke Email (`SendEmailDialog`)
- **Komponen / File:** `SendEmailDialog` (`src/components/documents/SendEmailDialog.tsx`), dipasang di `src/app/app/dokumen/[type]/[id]/page.tsx`
- **Basis:** `Modal`
- **Lokasi Tampil:** `/app/dokumen/[type]/[id]` (disembunyikan sepenuhnya saat status tenant `trial`)
- **Akses / Peran:** `school_admin`, `school_staff` (jika paket mendukung fitur kirim email dan tidak `isReadOnly`)
- **Pemicu:**
  - Klik tombol **Kirim ke Email** (mode `single`), atau
  - Klik tombol **Kirim Paket Email** (mode `package`, khusus dokumen `Kuitansi` yang memiliki lebih dari 1 dokumen dalam satu rantai).
- **Judul:**
  - Mode tunggal: `Kirim Dokumen ke Email`
  - Mode paket: `Kirim Paket Dokumen ke Email`
- **Isi & Aksi:**
  - Keterangan bahwa lampiran PDF identik dengan hasil cetak dan maksimal 2 penerima.
  - Input `Penerima 1` (wajib, default email pengguna yang login), `Penerima 2 (opsional)`, dan textarea `Pesan Pengantar (opsional)`.
  - Tombol `Batal` dan `Kirim Sekarang` (mengirim PDF via `sendDocumentEmailAction`).

---

### C. Modal di Area Manajemen Pengguna (`/app/pengguna`)

#### 5. Modal Undang Pengguna Baru (`InviteDialog`)
- **Komponen / File:** `InviteDialog` (`src/components/users/InviteDialog.tsx`), dipasang di `src/app/app/pengguna/page.tsx`
- **Basis:** `Modal`
- **Lokasi Tampil:** `/app/pengguna`
- **Akses / Peran:** Khusus `school_admin`
- **Pemicu:** Klik tombol **+ Undang Pengguna** (aktif selama slot akun paket masih tersedia).
- **Judul:** `Undang Pengguna Baru`
- **Isi & Aksi:**
  - Penjelasan bahwa pengguna terundang otomatis bergabung saat login dengan akun Google terkait.
  - Input `Alamat Email Google` (wajib) dan dropdown `Peran` (`Staf Sekolah` atau `Admin Sekolah`).
  - Tombol `Batal` dan `Kirim Undangan` (menjalankan `inviteUserAction`).

#### 6. Modal Konfirmasi Nonaktifkan / Aktifkan Akun Staf
- **Komponen / File:** Inline `ConfirmModal` di `MembersTable` (`src/components/users/MembersTable.tsx`)
- **Basis:** `ConfirmModal` (`danger = true` saat menonaktifkan, `false` saat mengaktifkan kembali)
- **Lokasi Tampil:** `/app/pengguna`
- **Akses / Peran:** Khusus `school_admin`
- **Pemicu:** Klik tombol **Nonaktifkan** atau **Aktifkan** pada baris anggota di tabel Daftar Anggota.
- **Judul:**
  - Saat aktif: `Nonaktifkan akun staf ini?`
  - Saat nonaktif: `Aktifkan kembali akun staf ini?`
- **Isi & Aksi:**
  - Pesan dampak aksi terhadap email anggota tersebut (termasuk catatan bahwa menonaktifkan akun tidak membebaskan slot batas paket).
  - Tombol `Batal` dan `Ya, Nonaktifkan` / `Ya, Aktifkan`.

#### 7. Modal Konfirmasi Batalkan Undangan
- **Komponen / File:** Inline `ConfirmModal` di `InvitationsTable` (`src/components/users/InvitationsTable.tsx`)
- **Basis:** `ConfirmModal` (`danger = true`)
- **Lokasi Tampil:** `/app/pengguna`
- **Akses / Peran:** Khusus `school_admin`
- **Pemicu:** Klik tombol **Batalkan** pada baris undangan berstatus `pending` di tabel Undangan.
- **Judul:** `Batalkan undangan ini?`
- **Isi & Aksi:**
  - Pesan bahwa undangan untuk `{email}` akan dibatalkan dan slot batas akun paket akan kembali tersedia.
  - Tombol `Batal` dan `Ya, Batalkan`.

---

### D. Modal di Area Langgananku (`/app/langgananku`)

#### 8. Modal Konfirmasi Batalkan Pengajuan Pembayaran
- **Komponen / File:** Inline `ConfirmModal` di `LangganankuClient` (`src/app/app/langgananku/LangganankuClient.tsx`)
- **Basis:** `ConfirmModal` (`danger = true`)
- **Lokasi Tampil:** `/app/langgananku`
- **Akses / Peran:** Khusus `school_admin`
- **Pemicu:** Klik tombol **Batalkan** pada pengajuan pembayaran yang berstatus `pending_verification`.
- **Judul:** `Batalkan pengajuan ini?`
- **Isi & Aksi:**
  - Pesan bahwa pengajuan `{invoiceNumber}` akan dibatalkan dan seluruh saldo tertahan (jika ada) akan dikembalikan otomatis.
  - Tombol `Batal` dan `Ya, Batalkan`.

---

### E. Modal di Area Super Admin (`/admin/*`)

#### 9. Modal Verifikasi / Setujui Pembayaran
- **Komponen / File:** Inline `Modal` di `PembayaranAdminClient` (`src/app/admin/pembayaran/PembayaranAdminClient.tsx`)
- **Basis:** `Modal`
- **Lokasi Tampil:** `/admin/pembayaran`
- **Akses / Peran:** Khusus `super_admin`
- **Pemicu:** Klik tombol **Setujui** pada baris pengajuan pembayaran berstatus `pending_verification`.
- **Judul:** `Verifikasi Pembayaran {invoiceNumber}`
- **Isi & Aksi:**
  - Penegasan bahwa nominal yang diterima **harus sama persis** dengan tagihan `{totalDueIdr}` (termasuk kode unik).
  - Input angka nominal diterima (`receivedInput`).
  - Tombol `Batal` dan `Konfirmasi Setuju`.

#### 10. Modal Tolak Pembayaran
- **Komponen / File:** Inline `Modal` di `PembayaranAdminClient` (`src/app/admin/pembayaran/PembayaranAdminClient.tsx`)
- **Basis:** `Modal`
- **Lokasi Tampil:** `/admin/pembayaran`
- **Akses / Peran:** Khusus `super_admin`
- **Pemicu:** Klik tombol **Tolak** pada baris pengajuan pembayaran berstatus `pending_verification`.
- **Judul:** `Tolak Pembayaran {invoiceNumber}`
- **Isi & Aksi:**
  - Textarea alasan penolakan (wajib diisi, akan ditampilkan ke tenant).
  - Tombol `Batal` dan `Tolak Pengajuan` (danger).

#### 11. Lightbox Pratinjau Bukti Pembayaran
- **Komponen / File:** `ImageLightbox` di `PembayaranAdminClient` (`src/app/admin/pembayaran/PembayaranAdminClient.tsx`) dan `LangganankuClient` (`src/app/app/langgananku/LangganankuClient.tsx`)
- **Basis:** `ImageLightbox` (`view-only + zoom`, `no-print`)
- **Lokasi Tampil:** `/admin/pembayaran` (`super_admin`) dan `/app/langgananku` (`school_admin` pemilik sekolah)
- **Akses / Peran:** `super_admin` dan `school_admin` pemilik `schoolId` (dilindungi RBAC pada `/api/media/.../payment-proofs/*`)
- **Pemicu:** Klik tombol **Bukti** (Admin) atau **Lihat Bukti** (Tenant) pada baris pengajuan pembayaran yang memiliki lampiran bukti (`proofPath`).
- **Isi & Aksi:**
  - Menampilkan gambar bukti pembayaran layar penuh dengan Zoom In/Out/Reset, *double-click* zoom, drag/pan, dan tombol `Tutup` (`Esc` / klik luar).

#### 12. Modal Konfirmasi Suspend / Pulihkan Tenant
- **Komponen / File:** Inline `ConfirmModal` di `TenantAdminClient` (`src/app/admin/tenant/TenantAdminClient.tsx`)
- **Basis:** `ConfirmModal` (`danger = true` saat suspend, `false` saat pulihkan)
- **Lokasi Tampil:** `/admin/tenant`
- **Akses / Peran:** Khusus `super_admin`
- **Pemicu:** Klik tombol **Suspend** atau **Pulihkan** pada baris sekolah/madrasah di Daftar Tenant.
- **Judul:**
  - Saat suspend: `Suspend {name}?`
  - Saat pulihkan: `Pulihkan {name}?`
- **Isi & Aksi:**
  - Pesan dampak aksi: saat suspend, staf sekolah langsung keluar dan Admin Sekolah diturunkan ke mode hanya-baca; saat pulihkan, akses kembali mengikuti status langganan/trial yang berlaku.
  - Tombol `Batal` dan `Ya, Suspend` / `Ya, Pulihkan`.

---

## Catatan Overlay Non-Modal

- **Drawer Navigasi Mobile (`Sidebar`):** Pada `src/components/layout/Sidebar.tsx`, terdapat backdrop layar penuh (`fixed inset-0`) untuk membuka/menutup sidebar navigasi pada layar kecil (`< md`). Elemen ini adalah *navigation drawer* responsif, bukan dialog modal (`role="dialog"`).

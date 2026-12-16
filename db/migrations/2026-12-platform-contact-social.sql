-- Migrasi idempoten: menambahkan kolom kontak dukungan & media sosial dinamis
-- pada tabel platform_settings untuk halaman legal publik & /admin/pengaturan.

alter table platform_settings
  add column if not exists support_email text,
  add column if not exists support_whatsapp text,
  add column if not exists support_address text,
  add column if not exists social_links jsonb not null default '[]'::jsonb;

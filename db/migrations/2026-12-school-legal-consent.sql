-- Migrasi idempoten: menambahkan kolom jejak audit persetujuan dokumen legal (UU PDP)
-- pada tabel schools. Data tenant lama dibiarkan NULL untuk menjaga integritas audit.

alter table schools
  add column if not exists legal_accepted_at timestamptz,
  add column if not exists legal_accepted_version text;

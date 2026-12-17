-- =====================================================================
-- Migrasi 001: Tambah kolom archived_at pada tabel plans (soft-archive)
-- Jalankan di Supabase SQL Editor. Idempoten: aman dijalankan ulang.
-- =====================================================================

alter table plans
  add column if not exists archived_at timestamptz;

create index if not exists plans_archived_order_idx
  on plans(archived_at, display_order);

-- Perbarui policy publik agar paket terarsip tidak pernah tampil ke publik.
drop policy if exists plans_public_select on plans;
create policy plans_public_select on plans for select to anon, authenticated
  using (visible_on_landing = true and archived_at is null);

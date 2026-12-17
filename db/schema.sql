-- =====================================================================
-- BOSAPP schema.sql — dijalankan sekali di Supabase SQL Editor.
-- Idempoten: aman dijalankan ulang.
-- =====================================================================

create extension if not exists pgcrypto;

-- =====================================================================
-- 1. Tabel Better Auth (driver Postgres)
-- =====================================================================

create table if not exists "user" (
  id            text primary key,
  name          text not null,
  email         text not null unique,
  email_verified boolean not null default false,
  image         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists session (
  id         text primary key,
  user_id    text not null references "user"(id) on delete cascade,
  token      text not null unique,
  expires_at timestamptz not null,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists session_user_idx on session(user_id);

create table if not exists account (
  id                      text primary key,
  user_id                 text not null references "user"(id) on delete cascade,
  account_id              text not null,
  provider_id              text not null,
  access_token             text,
  refresh_token            text,
  access_token_expires_at  timestamptz,
  refresh_token_expires_at timestamptz,
  scope                    text,
  id_token                 text,
  password                 text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index if not exists account_user_idx on account(user_id);

create table if not exists verification (
  id         text primary key,
  identifier text not null,
  value      text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- 2. Area platform: admin platform & pengaturan
-- =====================================================================

-- Admin platform (super_admin). TIDAK boleh punya memberships (dijaga trigger).
create table if not exists platform_admins (
  user_id    text primary key references "user"(id) on delete cascade,
  email      text not null,
  role       text not null default 'super_admin',
  created_at timestamptz not null default now()
);

-- Pengaturan platform: satu baris (id = 1).
create table if not exists platform_settings (
  id                       integer primary key default 1 check (id = 1),
  platform_name            text not null default 'BOSAPP',
  logo_path                text,                       -- Storage: platform/logo.png (fallback inisial)
  fee_fixed_idr            bigint not null default 2500,
  fee_percent              numeric(5,2) not null default 1.50,
  addon_price_single_idr   bigint not null default 1000,  -- harga per 1 kirim dokumen tunggal
  addon_price_package_idr  bigint not null default 1500,  -- harga per 1 kirim paket
  qris_image_path          text,                       -- Storage: platform/qris.png
  support_email            text,
  support_whatsapp         text,
  support_address          text,
  social_links             jsonb not null default '[]'::jsonb,
  updated_by               text references "user"(id),
  updated_at               timestamptz not null default now()
);

create table if not exists bank_accounts (
  id             uuid primary key default gen_random_uuid(),
  bank_name      text not null,
  account_number text not null,
  holder_name   text not null,
  is_active      boolean not null default true,
  display_order  integer not null default 0
);

-- =====================================================================
-- 3. Tenant (schools) + profil + template penomoran + KOP
-- =====================================================================

create table if not exists schools (
  id                  uuid primary key default gen_random_uuid(),
  institution_type    text not null check (institution_type in ('school','madrasah')),
  name                text not null,
  short_name          text not null,
  school_code         text not null,          -- placeholder {schoolId}, diturunkan dari short_name (mis. MTsNF)
  npsn                char(8) not null,       -- 8 digit
  nsm                 text,                   -- wajib bila madrasah
  head_name           text not null default '',
  treasurer_name      text not null default '',
  address             text not null default '',
  timezone            text not null default 'Asia/Jakarta',
  kop_lines           jsonb not null default '[]',
  logo_count          integer not null default 1 check (logo_count in (1,2)),
  logo_left_path      text,
  logo_right_path     text,
  status              text not null default 'trial'
                        check (status in ('trial','active','expired','suspended')),
  trial_used          boolean not null default true,   -- trial hanya sekali seumur akun tenant
  trial_started_at    timestamptz,
  trial_ends_at       timestamptz,
  active_subscription_id uuid,                -- fk ditambahkan setelah subscriptions dibuat
  trial_print_count   integer not null default 0,
  profile_completed   boolean not null default false,
  legal_accepted_at   timestamptz,
  legal_accepted_version text,
  created_by          text references "user"(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Keunikan lintas platform: NPSN, NSM, Nama, Nama Singkat [C10].
create unique index if not exists schools_npsn_uk on schools(npsn);
create unique index if not exists schools_nsm_uk on schools(nsm) where nsm is not null;
create unique index if not exists schools_name_uk on schools(lower(name));
create unique index if not exists schools_short_uk on schools(lower(short_name));

-- Template penomoran per jenis dokumen (dapat diatur school_admin) [D17].
create table if not exists school_number_templates (
  school_id uuid not null references schools(id) on delete cascade,
  doc_type  text not null,
  template  text not null,
  primary key (school_id, doc_type)
);

-- =====================================================================
-- 4. Keanggotaan & undangan
-- =====================================================================

create table if not exists memberships (
  id         uuid primary key default gen_random_uuid(),
  user_id    text not null references "user"(id) on delete cascade,
  school_id  uuid not null references schools(id) on delete cascade,
  role       text not null check (role in ('school_admin','school_staff')),
  status     text not null default 'active' check (status in ('active','disabled')),
  created_at timestamptz not null default now()
);
create unique index if not exists memberships_user_uk on memberships(user_id); -- satu email satu tenant
create index if not exists memberships_school_idx on memberships(school_id);

create table if not exists invitations (
  id          uuid primary key default gen_random_uuid(),
  school_id   uuid not null references schools(id) on delete cascade,
  email       text not null,
  role        text not null check (role in ('school_admin','school_staff')),
  status      text not null default 'pending'
                check (status in ('pending','used','cancelled')),
  created_by  text references "user"(id),
  created_at  timestamptz not null default now(),
  accepted_at timestamptz
);
create unique index if not exists invitations_pending_uk
  on invitations(school_id, lower(email)) where status = 'pending';
create index if not exists invitations_email_idx on invitations(lower(email));

-- =====================================================================
-- 5. Dokumen (satu tabel, kolom acuan relasional + data JSONB) [D18]
-- =====================================================================

create table if not exists documents (
  id               uuid primary key default gen_random_uuid(),
  school_id        uuid not null references schools(id) on delete cascade,
  type             text not null check (type in (
                     'SuratPesanan','SuratPenawaran','SuratPermintaanPenurunanHarga',
                     'BeritaAcaraKlarifikasiNegosiasiHarga','SuratPenawaranHargaRevisi',
                     'SuratPersetujuanPemesanan','SuratTagihan','BeritaAcaraSerahTerima',
                     'Kuitansi','SuratTandaTerima')),
  document_number  text not null,          -- immutable setelah terbit
  seq              integer not null,
  year             integer not null,
  date             date not null,
  ref_po_id        uuid references documents(id) on delete set null,  -- Surat Pesanan
  ref_offer_id     uuid references documents(id) on delete set null,  -- Surat Penawaran
  ref_request_id   uuid references documents(id) on delete set null,  -- Permintaan Penurunan Harga
  ref_baknh_id     uuid references documents(id) on delete set null,  -- BAKNH
  ref_revisi_id    uuid references documents(id) on delete set null,  -- Penawaran Revisi
  ref_approval_id  uuid references documents(id) on delete set null,  -- Persetujuan Pemesanan
  ref_invoice_id   uuid references documents(id) on delete set null,  -- Surat Tagihan
  ref_handover_id  uuid references documents(id) on delete set null,  -- BA Serah Terima
  ref_receipt_id   uuid references documents(id) on delete set null,  -- Kuitansi
  data             jsonb not null,         -- payload tervalidasi Zod per tipe (discriminated union)
  totals           jsonb not null default '{}',  -- grand total & terbilang dihitung server
  created_by       text references "user"(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create unique index if not exists documents_number_uk on documents(school_id, document_number);
create index if not exists documents_school_type_idx on documents(school_id, type, date desc);
create index if not exists documents_school_type_year_idx on documents(school_id, type, year);
create index if not exists documents_ref_po_idx on documents(ref_po_id);
create index if not exists documents_ref_receipt_idx on documents(ref_receipt_id);
create index if not exists documents_data_supplier_idx on documents(school_id);

-- Nomor acuan "Lainnya (isi manual)…" disimpan di data JSONB
-- (mis. data->>'refPoNumberManual'), tidak menjadi kolom relasional.

-- =====================================================================
-- 6. Penomoran dokumen: high-water mark + transaksi FOR UPDATE [D16][D17][J47]
-- =====================================================================

create table if not exists document_sequences (
  school_id uuid not null references schools(id) on delete cascade,
  doc_type  text not null,
  year      integer not null,
  last_seq  integer not null default 0,
  primary key (school_id, doc_type, year)
);

-- Nomor tagih (INV/TOP/KUO) per tenant, per prefiks, per tahun kalender tenant [F37].
create table if not exists invoice_sequences (
  school_id uuid not null references schools(id) on delete cascade,
  prefix    text not null check (prefix in ('INV','TOP','KUO')),
  year      integer not null,
  last_seq  integer not null default 0,
  primary key (school_id, prefix, year)
);

-- =====================================================================
-- 7. Paket & langganan
-- =====================================================================

create table if not exists plans (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  price_idr              bigint not null default 0,
  duration_unit          text not null default 'month' check (duration_unit in ('day','month')),
  duration_value         integer not null check (duration_value > 0),
  account_limit          integer not null default 1 check (account_limit >= 1),
  feature_package_print  boolean not null default false,
  feature_email_send     boolean not null default false,
  email_quota_single     bigint,   -- null = tanpa batas
  email_quota_package    bigint,   -- null = tanpa batas
  renewal_discount_percent numeric(5,2) not null default 0,
  display_order          integer not null default 0,
  visible_on_landing     boolean not null default true,
  is_trial               boolean not null default false,
  trial_print_limit      integer,
  archived_at            timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index if not exists plans_archived_order_idx on plans(archived_at, display_order);

create table if not exists subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  school_id              uuid not null references schools(id) on delete cascade,
  plan_id                uuid not null references plans(id),
  status                 text not null check (status in ('trial','active','expired','cancelled')),
  source                 text not null check (source in ('trial','payment','manual_adjustment')),
  period_start           timestamptz not null,
  period_end             timestamptz not null,
  payment_submission_id uuid,
  verified_at            timestamptz,
  created_at             timestamptz not null default now()
);
create index if not exists subscriptions_school_idx on subscriptions(school_id, period_end desc);

alter table schools
  drop constraint if exists schools_active_subscription_fk;
alter table schools
  add constraint schools_active_subscription_fk
  foreign key (active_subscription_id) references subscriptions(id) on delete set null;

-- Pemakaian kuota kirim email paket per periode langganan (reset otomatis saat
-- baris subscription baru dibuat pada aktivasi perdana/perpanjangan) [G41].
create table if not exists subscription_email_usage (
  subscription_id uuid primary key references subscriptions(id) on delete cascade,
  single_used     bigint not null default 0,
  package_used    bigint not null default 0
);

-- Kuota add-on dua jenis: TIDAK di-reset saat periode baru; dipakai hanya setelah
-- kuota paket periode berjalan habis [G41].
create table if not exists school_addon_quota (
  school_id          uuid primary key references schools(id) on delete cascade,
  single_remaining   bigint not null default 0,
  package_remaining  bigint not null default 0
);

-- =====================================================================
-- 8. Saldo dua tipe + mutasi + penyesuaian manual [F31][F32][F33]
-- =====================================================================

create table if not exists school_balances (
  school_id          uuid primary key references schools(id) on delete cascade,
  topup_balance_idr     bigint not null default 0,
  unique_code_balance_idr bigint not null default 0
);

create table if not exists balance_transactions (
  id             uuid primary key default gen_random_uuid(),
  school_id      uuid not null references schools(id) on delete cascade,
  balance_type   text not null check (balance_type in ('topup','unique_code')),
  direction      text not null check (direction in ('in','out')),
  amount_idr     bigint not null check (amount_idr > 0),
  kind           text not null check (kind in (
                   'topup_verified','unique_code_accum',
                   'submission_hold','hold_release','payment_applied','manual_adjustment')),
  submission_id  uuid,
  note           text not null default '',
  adjusted_by    text references "user"(id),
  created_at     timestamptz not null default now()
);
create index if not exists balance_tx_school_idx on balance_transactions(school_id, balance_type, created_at desc);

-- Log penyesuaian manual Super Admin (langganan & saldo) [F32][F39].
create table if not exists manual_adjustments (
  id             uuid primary key default gen_random_uuid(),
  school_id      uuid not null references schools(id) on delete cascade,
  target         text not null check (target in
                   ('subscription','balance_topup','balance_unique_code')),
  delta_idr      bigint,          -- khusus saldo: +/-
  new_period_end timestamptz,     -- khusus langganan manual
  note           text not null,
  created_by     text not null references "user"(id),
  created_at     timestamptz not null default now()
);

-- =====================================================================
-- 9. Pengajuan pembayaran (paket / topup / add-on kuota) [F33–F39][G40]
-- =====================================================================

create table if not exists payment_submissions (
  id                  uuid primary key default gen_random_uuid(),
  school_id           uuid not null references schools(id) on delete cascade,
  kind                text not null check (kind in ('package','topup','quota_addon')),
  status              text not null default 'pending_verification'
                        check (status in ('pending_verification','approved','rejected','cancelled')),
  -- rincian paket
  plan_id             uuid references plans(id),
  renewal_of_subscription_id uuid references subscriptions(id),
  -- rincian topup
  topup_amount_idr    bigint check (topup_amount_idr between 10000 and 2000000),
  -- rincian add-on kuota
  addon_single_qty     integer not null default 0 check (addon_single_qty >= 0),
  addon_package_qty    integer not null default 0 check (addon_package_qty >= 0),
  addon_price_single_idr bigint,
  addon_price_package_idr bigint,
  -- rincian perhitungan (urutan: harga -> diskon -> saldo -> fee -> kode unik) [F35]
  base_price_idr       bigint not null default 0,
  discount_amount_idr  bigint not null default 0,
  saldo_topup_used_idr    bigint not null default 0,
  saldo_unique_used_idr   bigint not null default 0,
  fee_amount_idr       bigint not null default 0,
  unique_code_idr      integer not null default 0,
  total_due_idr        bigint not null default 0,
  payment_method       text check (payment_method in ('transfer','qris')),
  bank_account_id      uuid references bank_accounts(id),
  invoice_number       text not null unique,
  invoice_year         integer not null,
  invoice_seq          integer not null,
  valid_until          timestamptz not null,
  proof_path           text,
  proof_uploaded_at    timestamptz,
  rejection_reason     text,
  verified_by          text references "user"(id),
  verified_at          timestamptz,
  created_by           text not null references "user"(id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint pay_method_required check (
    status <> 'pending_verification'
    or total_due_idr = 0
    or payment_method is not null
  ),
  constraint pay_topup_range check (kind <> 'topup' or topup_amount_idr is not null)
);

-- Satu pengajuan AKTIF per JENIS (paket, topup, add-on) [F38].
create unique index if not exists payment_active_kind_uk
  on payment_submissions(school_id, kind) where status = 'pending_verification';
create index if not exists payment_status_idx on payment_submissions(status, created_at desc);
create index if not exists payment_school_idx on payment_submissions(school_id, created_at desc);

-- =====================================================================
-- 10. Log email [I46]
-- =====================================================================

create table if not exists email_logs (
  id             uuid primary key default gen_random_uuid(),
  school_id      uuid references schools(id) on delete cascade,
  kind           text not null check (kind in (
                   'welcome','user_invitation','invoice_package','invoice_topup',
                   'invoice_quota_addon','verification_result','document_send')),
  recipients     jsonb not null default '[]',   -- maks 2 penerima untuk document_send
  status         text not null check (status in ('sent','failed')),
  error_message  text,
  submission_id  uuid references payment_submissions(id) on delete set null,
  document_id    uuid references documents(id) on delete set null,
  quota_kind     text check (quota_kind in ('single','package')),
  created_at     timestamptz not null default now()
);
create index if not exists email_logs_school_idx on email_logs(school_id, created_at desc);

-- =====================================================================
-- 11. Fungsi domain & helper
-- =====================================================================

-- ID pengguna aktif (text) dari klaim JWT `request.jwt.claims` yang disetel
-- oleh `withTenantTx` (tidak memakai auth.uid() karena ID Better Auth bertipe text, bukan uuid).
create or replace function bos_current_user_id()
returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub';
$$;

-- Keanggotaan tenant untuk RLS.
create or replace function bos_is_member(p_school uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships m
    where m.school_id = p_school
      and m.user_id = bos_current_user_id()
      and m.status = 'active'
  );
$$;

create or replace function bos_member_role(p_school uuid)
returns text language sql stable security definer set search_path = public as $$
  select m.role from memberships m
  where m.school_id = p_school and m.user_id = bos_current_user_id() and m.status = 'active'
  limit 1;
$$;

create or replace function bos_is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from platform_admins pa
    where pa.user_id = bos_current_user_id()
      and not exists (select 1 from memberships mm where mm.user_id = bos_current_user_id())
  );
$$;

-- Pengaman bawah: email platform_admin dilarang jadi anggota tenant [A3].
create or replace function trg_memberships_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from platform_admins pa where pa.user_id = new.user_id) then
    raise exception 'Akun platform tidak boleh menjadi anggota tenant';
  end if;
  if exists (
    select 1 from platform_admins pa join "user" u on u.id = pa.user_id
    where lower(u.email) = (select lower(email) from "user" where id = new.user_id)
  ) then
    raise exception 'Email area platform tidak boleh bergabung ke tenant';
  end if;
  return new;
end;
$$;
drop trigger if exists memberships_guard on memberships;
create trigger memberships_guard before insert on memberships
  for each row execute function trg_memberships_guard();

-- Bootstrap tenant: template penomoran default, baris saldo, kuota add-on [D17][F32][G41].
create or replace function trg_schools_bootstrap()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into school_number_templates (school_id, doc_type, template)
  values
    (new.id,'SuratPesanan',                        '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}'),
    (new.id,'SuratPenawaran',                      '{seq}/{docCode}/{monthRoman}/{year}'),
    (new.id,'SuratPermintaanPenurunanHarga',        '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}'),
    (new.id,'BeritaAcaraKlarifikasiNegosiasiHarga', '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}'),
    (new.id,'SuratPenawaranHargaRevisi',            '{seq}/{docCode}/{monthRoman}/{year}'),
    (new.id,'SuratPersetujuanPemesanan',            '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}'),
    (new.id,'SuratTagihan',                        '{seq}/{docCode}/{monthRoman}/{year}'),
    (new.id,'BeritaAcaraSerahTerima',               '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}'),
    (new.id,'Kuitansi',                             '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}'),
    (new.id,'SuratTandaTerima',                     '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}')
  on conflict (school_id, doc_type) do nothing;

  insert into school_balances (school_id) values (new.id) on conflict do nothing;
  insert into school_addon_quota (school_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
drop trigger if exists schools_bootstrap on schools;
create trigger schools_bootstrap after insert on schools
  for each row execute function trg_schools_bootstrap();

-- Bulan Romawi & kode dokumen & template default.
create or replace function bos_month_roman(p_month integer)
returns text language sql immutable as $$
  select (array['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'])[p_month];
$$;

create or replace function bos_doc_code(p_type text)
returns text language sql immutable as $$
  select case p_type
    when 'Kuitansi' then 'KW'
    when 'SuratPenawaran' then 'SP'
    when 'SuratPersetujuanPemesanan' then 'SPP'
    when 'SuratPesanan' then 'SPn'
    when 'SuratTagihan' then 'ST'
    when 'BeritaAcaraSerahTerima' then 'BA'
    when 'SuratPermintaanPenurunanHarga' then 'SPPH'
    when 'BeritaAcaraKlarifikasiNegosiasiHarga' then 'BAKNH'
    when 'SuratPenawaranHargaRevisi' then 'SPHR'
    when 'SuratTandaTerima' then 'STT'
    else 'DOC'
  end;
$$;

create or replace function bos_is_vendor_doc(p_type text)
returns boolean language sql immutable as $$
  select p_type in ('SuratPenawaran','SuratTagihan','SuratPenawaranHargaRevisi');
$$;

-- Terbitkan nomor dokumen transaksional (high-water; tidak pernah dipakai ulang) [D16][D17][J47].
create or replace function bos_issue_document_number(
  p_school uuid, p_type text, p_date date
)
returns table (seq_out integer, year_out integer, document_number text)
language plpgsql security definer set search_path = public as $$
declare
  v_year  integer;
  v_month integer;
  v_seq   integer;
  v_tpl   text;
  v_code  text;
  v_school_code text;
  v_num   text;
begin
  -- tahun & bulan kalender tenant sesuai zona waktu tenant [C12][D17]
  select extract(year from (p_date::timestamp at time zone coalesce(s.timezone,'Asia/Jakarta')))::int,
         extract(month from (p_date::timestamp at time zone coalesce(s.timezone,'Asia/Jakarta')))::int,
         s.school_code
    into v_year, v_month, v_school_code
    from schools s where s.id = p_school;
  if v_year is null then
    raise exception 'Sekolah tidak ditemukan';
  end if;

  insert into document_sequences (school_id, doc_type, year, last_seq)
  values (p_school, p_type, v_year, 0)
  on conflict (school_id, doc_type, year) do nothing;

  update document_sequences ds
     set last_seq = ds.last_seq + 1
   where ds.school_id = p_school and ds.doc_type = p_type and ds.year = v_year
  returning ds.last_seq into v_seq;
  -- (UPDATE mengunci baris; setara SELECT ... FOR UPDATE)

  select t.template into v_tpl
    from school_number_templates t
   where t.school_id = p_school and t.doc_type = p_type;
  if v_tpl is null or v_tpl = '' then
    v_tpl := case when bos_is_vendor_doc(p_type)
                   then '{seq}/{docCode}/{monthRoman}/{year}'
                   else '422.7/{seq}/{docCode}/{schoolId}/{monthRoman}/{year}' end;
  end if;

  v_code := bos_doc_code(p_type);
  v_num := replace(v_tpl, '{seq}',       lpad(v_seq::text, 3, '0'));
  v_num := replace(v_num, '{docCode}',   v_code);
  v_num := replace(v_num, '{schoolId}',  coalesce(v_school_code, ''));
  v_num := replace(v_num, '{monthRoman}', bos_month_roman(v_month));
  v_num := replace(v_num, '{year}',      v_year::text);

  seq_out := v_seq; year_out := v_year; document_number := v_num;
  return next;
end;
$$;

-- Nomor tagih otomatis per prefiks: INV/TOP/KUO-{schoolCode}-{tahun}-{urut 5 digit} [F37].
create or replace function bos_next_invoice_number(
  p_school uuid, p_prefix text
)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_year integer; v_seq integer; v_code text;
begin
  select extract(year from (now() at time zone coalesce(s.timezone,'Asia/Jakarta')))::int,
         s.school_code
    into v_year, v_code from schools s where s.id = p_school;

  insert into invoice_sequences (school_id, prefix, year, last_seq)
  values (p_school, p_prefix, v_year, 0)
  on conflict (school_id, prefix, year) do nothing;

  update invoice_sequences iseq
     set last_seq = iseq.last_seq + 1
   where iseq.school_id = p_school and iseq.prefix = p_prefix and iseq.year = v_year
  returning iseq.last_seq into v_seq;

  return p_prefix || '-' || coalesce(v_code,'') || '-' || v_year::text || '-' || lpad(v_seq::text, 5, '0');
end;
$$;

-- Kode unik 3-4 digit acak, unik terhadap pengajuan AKTIF tenant saat itu [F34].
create or replace function bos_generate_unique_code(p_school uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_code integer; v_ok boolean := false;
begin
  while not v_ok loop
    v_code := case when random() < 0.5
                   then (100 + floor(random()*900))::int       -- 3 digit
                   else (1000 + floor(random()*9000))::int end; -- 4 digit
    v_ok := not exists (
      select 1 from payment_submissions ps
       where ps.school_id = p_school
         and ps.status = 'pending_verification'
         and ps.unique_code_idr = v_code
    );
  end loop;
  return v_code;
end;
$$;

-- =====================================================================
-- 12. Row Level Security
-- Catatan: jalur platform (service_role) bypass RLS untuk tabel platform saja;
-- jalur tenant memakai klaim request.jwt.claims sehingga auth.uid() aktif [J47].
-- =====================================================================

alter table documents            enable row level security;
alter table schools              enable row level security;
alter table school_number_templates enable row level security;
alter table memberships          enable row level security;
alter table invitations          enable row level security;
alter table document_sequences   enable row level security;
alter table invoice_sequences    enable row level security;
alter table plans                enable row level security;
alter table subscriptions        enable row level security;
alter table subscription_email_usage enable row level security;
alter table school_addon_quota   enable row level security;
alter table school_balances      enable row level security;
alter table balance_transactions enable row level security;
alter table manual_adjustments   enable row level security;
alter table payment_submissions  enable row level security;
alter table email_logs           enable row level security;
alter table platform_settings    enable row level security;
alter table bank_accounts        enable row level security;
alter table platform_admins      enable row level security;

-- documents: hanya anggota tenant; hapus hanya school_admin [A5][J47].
drop policy if exists documents_select on documents;
create policy documents_select on documents for select to authenticated
  using (bos_is_member(school_id));
drop policy if exists documents_insert on documents;
create policy documents_insert on documents for insert to authenticated
  with check (bos_is_member(school_id));
drop policy if exists documents_update on documents;
create policy documents_update on documents for update to authenticated
  using (bos_is_member(school_id)) with check (bos_is_member(school_id));
drop policy if exists documents_delete on documents;
create policy documents_delete on documents for delete to authenticated
  using (bos_member_role(school_id) = 'school_admin');

-- schools: anggota bisa baca; school_admin bisa ubah; pendaftar bisa membuat tenant [A1].
drop policy if exists schools_select on schools;
create policy schools_select on schools for select to authenticated
  using (bos_is_member(id) or created_by = bos_current_user_id());
drop policy if exists schools_insert on schools;
create policy schools_insert on schools for insert to authenticated
  with check (created_by = bos_current_user_id());
drop policy if exists schools_update on schools;
create policy schools_update on schools for update to authenticated
  using (bos_member_role(id) = 'school_admin') with check (bos_member_role(id) = 'school_admin');

drop policy if exists templates_all on school_number_templates;
create policy templates_all on school_number_templates for all to authenticated
  using (bos_is_member(school_id)) with check (bos_is_member(school_id));

-- memberships/invitations.
drop policy if exists memberships_select on memberships;
create policy memberships_select on memberships for select to authenticated
  using (user_id = bos_current_user_id() or bos_is_member(school_id));
drop policy if exists memberships_insert on memberships;
create policy memberships_insert on memberships for insert to authenticated
  with check (bos_current_user_id() = user_id); -- penggabungan via undangan
drop policy if exists memberships_update on memberships;
create policy memberships_update on memberships for update to authenticated
  using (bos_member_role(school_id) = 'school_admin')
  with check (bos_member_role(school_id) = 'school_admin');
drop policy if exists memberships_delete on memberships;
create policy memberships_delete on memberships for delete to authenticated
  using (bos_member_role(school_id) = 'school_admin');

drop policy if exists invitations_all on invitations;
create policy invitations_all on invitations for all to authenticated
  using (bos_member_role(school_id) = 'school_admin')
  with check (bos_member_role(school_id) = 'school_admin');

-- plans: publik hanya yang tampil di landing & aktif (tidak terarsip); tenant (authenticated) bisa baca katalog [K49][E24].
drop policy if exists plans_public_select on plans;
create policy plans_public_select on plans for select to anon, authenticated
  using (visible_on_landing = true and archived_at is null);
drop policy if exists plans_auth_select on plans;
create policy plans_auth_select on plans for select to authenticated
  using (true);

-- Data langganan/pembayaran/saldo: hanya school_admin tenant terkait [E24][F32][F42].
drop policy if exists subs_select on subscriptions;
create policy subs_select on subscriptions for select to authenticated
  using (bos_member_role(school_id) = 'school_admin');

drop policy if exists subs_usage_select on subscription_email_usage;
create policy subs_usage_select on subscription_email_usage for select to authenticated
  using (exists (select 1 from subscriptions s
                  where s.id = subscription_email_usage.subscription_id
                    and bos_member_role(s.school_id) = 'school_admin'));

drop policy if exists addon_quota_select on school_addon_quota;
create policy addon_quota_select on school_addon_quota for select to authenticated
  using (bos_member_role(school_id) = 'school_admin');

drop policy if exists payments_select on payment_submissions;
create policy payments_select on payment_submissions for select to authenticated
  using (bos_member_role(school_id) = 'school_admin');
drop policy if exists payments_write on payment_submissions;
create policy payments_write on payment_submissions for insert to authenticated
  with check (bos_member_role(school_id) = 'school_admin');
drop policy if exists payments_update on payment_submissions;
create policy payments_update on payment_submissions for update to authenticated
  using (bos_member_role(school_id) = 'school_admin')
  with check (bos_member_role(school_id) = 'school_admin');

drop policy if exists balances_select on school_balances;
create policy balances_select on school_balances for select to authenticated
  using (bos_member_role(school_id) = 'school_admin');

drop policy if exists balance_tx_select on balance_transactions;
create policy balance_tx_select on balance_transactions for select to authenticated
  using (bos_member_role(school_id) = 'school_admin');

drop policy if exists email_logs_select on email_logs;
create policy email_logs_select on email_logs for select to authenticated
  using (bos_member_role(school_id) = 'school_admin');

-- Tabel platform (settings, bank, adjustments, admins, sequences):
-- TIDAK ada policy untuk peran anon/authenticated -> hanya service_role (platform).
-- document_sequences & invoice_sequences juga tanpa policy tenant: penomoran hanya
-- lewat fungsi SECURITY DEFINER di atas (jalur server terklaim) [J47].

-- Hak akses tabel untuk peran `authenticated` & `anon` (tetap dibatasi ketat oleh RLS di atas).
grant usage on schema public to anon, authenticated;
grant select on plans to anon, authenticated;
grant select, insert, update, delete on
  documents,
  schools,
  school_number_templates,
  memberships,
  invitations,
  payment_submissions
to authenticated;
grant select on
  subscriptions,
  subscription_email_usage,
  school_addon_quota,
  school_balances,
  balance_transactions,
  email_logs,
  "user"
to authenticated;
grant execute on function
  bos_current_user_id(),
  bos_is_member(uuid),
  bos_member_role(uuid),
  bos_is_super_admin(),
  bos_month_roman(integer),
  bos_doc_code(text),
  bos_is_vendor_doc(text),
  bos_issue_document_number(uuid, text, date),
  bos_next_invoice_number(uuid, text),
  bos_generate_unique_code(uuid)
to authenticated;

-- =====================================================================
-- 13. Seed
-- =====================================================================

insert into platform_settings (id) values (1) on conflict (id) do nothing;

insert into bank_accounts (bank_name, account_number, holder_name, is_active, display_order)
values ('Bank Contoh', '1234567890', 'BOSAPP', true, 0)
on conflict do nothing;

-- Paket trial (akses penuh KECUALI Cetak Paket & kirim email; batas cetak tunggal 3) [E25].
insert into plans (name, price_idr, duration_unit, duration_value, account_limit,
                   feature_package_print, feature_email_send,
                   email_quota_single, email_quota_package,
                   renewal_discount_percent, display_order, visible_on_landing,
                   is_trial, trial_print_limit)
values ('Coba Gratis', 0, 'day', 7, 1,
        false, false, 0, 0,
        0, 0, true, true, 3)
on conflict do nothing;

-- Contoh paket berbayar (nilai dapat diubah Super Admin di UI).
insert into plans (name, price_idr, duration_unit, duration_value, account_limit,
                   feature_package_print, feature_email_send,
                   email_quota_single, email_quota_package,
                   renewal_discount_percent, display_order, visible_on_landing)
values
  ('Paket Bulanan', 150000, 'month', 1, 3, true, true, 20, 5, 10.00, 1, true),
  ('Paket Tahunan', 1500000, 'month', 12, 10, true, true, 200, 50, 15.00, 2, true)
on conflict do nothing;

alter table public.users
  add column if not exists address text,
  add column if not exists date_of_birth date,
  add column if not exists nic text,
  add column if not exists school text,
  add column if not exists shy smallint check (shy between 1 and 3),
  add column if not exists exam_year smallint check (exam_year between 2025 and 2040),
  add column if not exists guardian_mobile text,
  add column if not exists terms_accepted_at timestamptz;

create unique index if not exists users_nic_unique_idx
  on public.users (nic)
  where nic is not null;

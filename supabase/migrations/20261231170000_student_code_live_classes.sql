begin;

alter table public.users
  add column if not exists student_code text;

create unique index if not exists users_student_code_unique_idx
  on public.users(student_code)
  where student_code is not null;

create table public.live_classes (
  id bigint generated always as identity primary key,
  class_id bigint not null
    references public.classes(class_id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  starts_at timestamptz not null,
  link text not null check (link like 'https://%'),
  created_at timestamptz not null default now()
);

alter table public.live_classes enable row level security;
revoke all on public.live_classes from anon;
grant select, insert, update, delete on public.live_classes to authenticated;
grant all privileges on public.live_classes to service_role;
grant usage, select on sequence public.live_classes_id_seq to authenticated, service_role;

create policy teacher_manage_live_classes
  on public.live_classes for all to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'teacher'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'teacher'
    )
  );

create policy student_read_enrolled_live_classes
  on public.live_classes for select to authenticated
  using (
    exists (
      select 1
      from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      where ca.class_id = live_classes.class_id
        and u.user_id = (select auth.uid())
    )
  );

commit;

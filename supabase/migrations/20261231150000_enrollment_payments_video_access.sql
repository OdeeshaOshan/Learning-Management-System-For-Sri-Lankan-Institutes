begin;

alter table public.class_assignment
  add column is_free_card boolean not null default false;

alter table public.class_videos
  add column allow_paid boolean not null default true,
  add column allow_late boolean not null default false,
  add column allow_unpaid boolean not null default false,
  add column allow_free_card boolean not null default true;

create table public.enrollment_payments (
  id bigint generated always as identity primary key,
  assignment_id bigint not null
    references public.class_assignment(id) on delete cascade,
  month text not null
    check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  status text not null
    check (status in ('paid', 'late', 'unpaid')),
  created_at timestamp with time zone not null default now(),
  constraint enrollment_payments_one_status_per_month
    unique (assignment_id, month)
);

create index if not exists class_assignment_class_student_lookup_idx
  on public.class_assignment(class_id, student_id);

grant select, insert, update, delete
  on table public.class_assignment, public.class_videos, public.enrollment_payments
  to authenticated;
grant all privileges
  on table public.class_assignment, public.class_videos, public.enrollment_payments
  to service_role;
grant usage, select
  on sequence public.enrollment_payments_id_seq
  to authenticated, service_role;

alter table public.class_assignment enable row level security;
alter table public.class_videos enable row level security;
alter table public.enrollment_payments enable row level security;

do $$
declare
  policy_name text;
begin
  for policy_name in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'class_assignment'
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  loop
    execute format('drop policy %I on public.class_assignment', policy_name);
  end loop;

  for policy_name in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'class_videos'
  loop
    execute format('drop policy %I on public.class_videos', policy_name);
  end loop;
end
$$;

create policy lms_task4_staff_insert_enrollment
  on public.class_assignment for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_insert_enrollment_guard
  on public.class_assignment as restrictive for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_staff_update_enrollment
  on public.class_assignment for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_update_enrollment_guard
  on public.class_assignment as restrictive for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_staff_delete_enrollment
  on public.class_assignment for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_delete_enrollment_guard
  on public.class_assignment as restrictive for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_authenticated_select_payment
  on public.enrollment_payments for select to authenticated
  using (true);
create policy lms_task4_own_payment_select_guard
  on public.enrollment_payments as restrictive for select to authenticated
  using (
    exists (
      select 1
      from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      where ca.id = enrollment_payments.assignment_id
        and u.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_staff_insert_payment
  on public.enrollment_payments for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_insert_payment_guard
  on public.enrollment_payments as restrictive for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_staff_update_payment
  on public.enrollment_payments for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_update_payment_guard
  on public.enrollment_payments as restrictive for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_staff_delete_payment
  on public.enrollment_payments for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_delete_payment_guard
  on public.enrollment_payments as restrictive for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task4_video_select_access
  on public.class_videos for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
    or exists (
      select 1
      from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      left join public.enrollment_payments ep
        on ep.assignment_id = ca.id
        and ep.month = class_videos.month
      where ca.class_id = class_videos.class_id
        and u.user_id = (select auth.uid())
        and case
          when ca.is_free_card then class_videos.allow_free_card
          when coalesce(ep.status, 'unpaid') = 'paid' then class_videos.allow_paid
          when ep.status = 'late' then class_videos.allow_late
          else class_videos.allow_unpaid
        end
    )
  );

create policy lms_task4_staff_insert_video
  on public.class_videos for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_update_video
  on public.class_videos for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task4_staff_delete_video
  on public.class_videos for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

commit;

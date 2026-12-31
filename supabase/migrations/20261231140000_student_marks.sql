begin;

create table public.student_marks (
  id bigint generated always as identity primary key,
  student_id bigint not null
    references public.users(student_id) on delete cascade,
  class_id bigint not null
    references public.classes(class_id) on delete restrict,
  assessment_type text not null
    check (assessment_type in ('paper', 'exam')),
  assessment_name text not null
    check (char_length(btrim(assessment_name)) > 0),
  score smallint not null
    check (score between 0 and 100),
  created_at timestamp with time zone not null default now(),
  constraint student_marks_one_result_per_assessment
    unique (student_id, class_id, assessment_type, assessment_name)
);

create index student_marks_class_id_idx on public.student_marks(class_id);

grant select, insert, update, delete on table public.student_marks to authenticated;
grant all privileges on table public.student_marks to service_role;
grant select on table public.classes to authenticated;

alter table public.student_marks enable row level security;
alter table public.classes enable row level security;

create policy lms_task5_authenticated_select_mark
  on public.student_marks for select to authenticated
  using (true);
create policy lms_task5_own_mark_select_guard
  on public.student_marks as restrictive for select to authenticated
  using (
    exists (
      select 1 from public.users u
      where u.student_id = student_marks.student_id
        and u.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task5_teacher_insert_mark
  on public.student_marks for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
    and exists (
      select 1 from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      join public.profiles p on p.id = u.user_id
      where ca.student_id = student_marks.student_id
        and ca.class_id = student_marks.class_id
        and p.role = 'student'
    )
  );
create policy lms_task5_teacher_insert_mark_guard
  on public.student_marks as restrictive for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
    and exists (
      select 1 from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      join public.profiles p on p.id = u.user_id
      where ca.student_id = student_marks.student_id
        and ca.class_id = student_marks.class_id
        and p.role = 'student'
    )
  );

create policy lms_task5_teacher_update_mark
  on public.student_marks for update to authenticated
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
create policy lms_task5_teacher_update_mark_guard
  on public.student_marks as restrictive for update to authenticated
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

create policy lms_task5_teacher_delete_mark
  on public.student_marks for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task5_teacher_delete_mark_guard
  on public.student_marks as restrictive for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task5_authenticated_select_class_for_marks
  on public.classes for select to authenticated
  using (true);
drop policy if exists lms_task3_own_class_select_guard on public.classes;
create policy lms_task5_own_class_select_guard
  on public.classes as restrictive for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
    or exists (
      select 1
      from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      where ca.class_id = classes.class_id
        and u.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.student_marks sm
      join public.users u on u.student_id = sm.student_id
      where sm.class_id = classes.class_id
        and u.user_id = (select auth.uid())
    )
  );

commit;

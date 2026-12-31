begin;

grant select, insert, update, delete on table public.class_assignment to authenticated;
grant all privileges on table public.class_assignment to service_role;

alter table public.class_assignment enable row level security;

do $$
begin
  if exists (
    select 1
    from public.class_assignment
    group by student_id, class_id
    having count(*) > 1
  ) then
    raise exception 'Duplicate class enrollments exist. Resolve them before applying this migration.';
  end if;
end
$$;

alter table public.class_assignment
  add constraint class_assignment_student_class_unique unique (student_id, class_id);

create policy lms_task2_teacher_insert_enrollment
  on public.class_assignment for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task2_teacher_insert_enrollment_guard
  on public.class_assignment as restrictive for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task2_teacher_update_enrollment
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
create policy lms_task2_teacher_update_enrollment_guard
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

create policy lms_task2_teacher_delete_enrollment
  on public.class_assignment for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task2_teacher_delete_enrollment_guard
  on public.class_assignment as restrictive for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

commit;

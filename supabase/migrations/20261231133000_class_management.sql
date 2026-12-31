begin;

grant select, insert, update, delete on table public.classes to authenticated;
grant all privileges on table public.classes to service_role;

alter table public.classes enable row level security;

create policy lms_task3_authenticated_select_class
  on public.classes for select to authenticated
  using (true);
create policy lms_task3_own_class_select_guard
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
  );

create policy lms_task3_staff_insert_class
  on public.classes for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task3_staff_insert_class_guard
  on public.classes as restrictive for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task3_staff_update_class
  on public.classes for update to authenticated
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
create policy lms_task3_staff_update_class_guard
  on public.classes as restrictive for update to authenticated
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

create policy lms_task3_staff_delete_class
  on public.classes for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );
create policy lms_task3_staff_delete_class_guard
  on public.classes as restrictive for delete to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

commit;

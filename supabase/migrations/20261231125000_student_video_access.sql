begin;

grant select on table public.users, public.class_assignment, public.class_videos to authenticated;
grant all privileges on table public.users, public.class_assignment, public.class_videos to service_role;

alter table public.users enable row level security;
alter table public.class_assignment enable row level security;
alter table public.class_videos enable row level security;

create policy lms_task1_authenticated_select
  on public.users for select to authenticated
  using (true);
create policy lms_task1_own_user_select
  on public.users as restrictive for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task1_authenticated_select
  on public.class_assignment for select to authenticated
  using (true);
create policy lms_task1_own_assignment_select
  on public.class_assignment as restrictive for select to authenticated
  using (
    exists (
      select 1 from public.users u
      where u.student_id = class_assignment.student_id
        and u.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

create policy lms_task1_authenticated_select
  on public.class_videos for select to authenticated
  using (true);
create policy lms_task1_enrolled_class_video_select
  on public.class_videos as restrictive for select to authenticated
  using (
    exists (
      select 1
      from public.class_assignment ca
      join public.users u on u.student_id = ca.student_id
      where ca.class_id = class_videos.class_id
        and u.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('teacher', 'admin')
    )
  );

commit;

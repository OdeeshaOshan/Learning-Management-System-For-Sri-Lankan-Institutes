begin;

alter table public.live_classes
  add column meeting_links jsonb not null default '[]'::jsonb;

alter table public.live_classes
  add constraint live_classes_meeting_links_array
  check (jsonb_typeof(meeting_links) = 'array');

update public.live_classes
set meeting_links = jsonb_build_array(
  jsonb_build_object('label', 'Join live class', 'url', link)
)
where jsonb_array_length(meeting_links) = 0;

commit;

-- Job tracking dashboard ("JobTrack") — single-user schema.
-- Ported from the Claude Design `Job Dashboard.dc.html` DCLogic data model.
-- No auth: this is a local-dev, single-user app. RLS is enabled with a permissive
-- policy so the anon key can read/write. NOT production-safe.

create type job_status as enum (
  'Saved', 'Applied', 'Phone screen', 'Interview', 'Offer', 'Accepted', 'Rejected', 'Ghosted'
);

-- Reusable résumé / cover-letter documents. May optionally carry an uploaded
-- file (stored in the `documents` storage bucket below).
create table documents (
  id         uuid primary key default gen_random_uuid(),
  type       text not null check (type in ('resume', 'cover')),
  name       text not null,
  role       text not null default 'General',
  file_path  text,
  file_name  text,
  created_at timestamptz not null default now()
);

-- Job applications.
create table jobs (
  id           uuid primary key default gen_random_uuid(),
  company      text not null,
  role         text not null default '—',
  salary       text not null default '—',
  location     text not null default '—',
  status       job_status not null default 'Applied',
  updated_at   timestamptz not null default now(),
  notify_email boolean not null default false,
  notify_text  boolean not null default false,
  -- Removing a document nulls the reference (design's removeDocument behaviour).
  resume_id    uuid references documents (id) on delete set null,
  cover_id     uuid references documents (id) on delete set null,
  next_label   text,
  next_urgency text check (next_urgency in ('today', 'soon', 'later')),
  jd           text,
  created_at   timestamptz not null default now()
);

-- Contacts embedded per job (name/role/email); `position` preserves display order.
create table contacts (
  id       uuid primary key default gen_random_uuid(),
  job_id   uuid not null references jobs (id) on delete cascade,
  name     text not null,
  role     text not null default '',
  email    text not null default '',
  position int not null default 0
);

-- Follow-ups. The design's today/soon/later "when" bucket is derived from `due_at`.
create table follow_ups (
  id      uuid primary key default gen_random_uuid(),
  job_id  uuid not null references jobs (id) on delete cascade,
  action  text not null,
  detail  text not null default '',
  channel text not null check (channel in ('email', 'text')),
  due_at  timestamptz not null,
  timing  text not null default '1day'
);

-- Notification defaults — a single row (id = 1).
create table notification_settings (
  id     int primary key default 1,
  timing text not null default '1day',
  email  boolean not null default true,
  text   boolean not null default true,
  constraint singleton check (id = 1)
);

create index contacts_job_id_idx on contacts (job_id);
create index follow_ups_job_id_idx on follow_ups (job_id);
create index follow_ups_due_at_idx on follow_ups (due_at);
create index jobs_created_at_idx on jobs (created_at desc);

-- Permissive RLS (local dev, single-user). Real auth would replace these.
alter table documents enable row level security;
alter table jobs enable row level security;
alter table contacts enable row level security;
alter table follow_ups enable row level security;
alter table notification_settings enable row level security;

create policy anon_all on documents             for all using (true) with check (true);
create policy anon_all on jobs                   for all using (true) with check (true);
create policy anon_all on contacts               for all using (true) with check (true);
create policy anon_all on follow_ups             for all using (true) with check (true);
create policy anon_all on notification_settings  for all using (true) with check (true);

-- PostgREST needs table-level privileges in addition to RLS policies. Grant the
-- local anon/authenticated roles access to these tables (local dev only).
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;

-- Storage: private bucket for uploaded document files. View/download uses
-- short-lived signed URLs. Permissive object policy (same posture as the table
-- policies above — NOT production-safe).
insert into storage.buckets (id, name, public)
  values ('documents', 'documents', false)
  on conflict (id) do nothing;

create policy documents_anon_all on storage.objects
  for all using (bucket_id = 'documents') with check (bucket_id = 'documents');

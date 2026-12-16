-- Each experience is edited as a unit. Keep its bullets in display order with
-- stable IDs, so choosing one for a job does not depend on its array index.
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  details text not null default '',
  bullets jsonb not null check (jsonb_typeof(bullets) = 'array' and jsonb_array_length(bullets) > 0),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now()
);
create index experiences_by_owner on public.experiences (user_id, created_at);

-- An explicit save appends a complete, ordered copy, never a live reference
-- to the library. Two tabs cannot both publish the same next revision.
alter table public.jobs add constraint jobs_id_owner_key unique (id, user_id);
create table public.resume_selections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id uuid not null,
  revision integer not null check (revision > 0),
  sections jsonb not null check (jsonb_typeof(sections) = 'array'),
  submitted boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (job_id, user_id) references public.jobs (id, user_id) on delete cascade,
  unique (job_id, revision),
  check (not submitted or jsonb_array_length(sections) > 0)
);
create index selections_by_owner on public.resume_selections (user_id, job_id);

alter table public.experiences enable row level security;
alter table public.resume_selections enable row level security;
revoke all on public.experiences, public.resume_selections from public, anon, authenticated;
grant select, insert, update, delete on public.experiences to authenticated;
grant select, insert on public.resume_selections to authenticated;
create policy own_experiences on public.experiences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy read_own_selections on public.resume_selections for select to authenticated
  using (user_id = (select auth.uid()));
create policy save_own_selections on public.resume_selections for insert to authenticated
  with check (user_id = (select auth.uid()));

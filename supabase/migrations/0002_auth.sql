-- Per-user isolation. Adds an owner (user_id) to every table, scopes RLS to the
-- authenticated user, and removes the permissive anon-open access from 0001.
-- Runs against empty tables (fresh local reset; cloud tables are empty), so the
-- NOT NULL owner columns need no backfill.

-- Owner column on each per-user table. `default auth.uid()` fills it from the
-- caller's JWT on insert, so the data layer never has to send user_id.
alter table jobs       add column user_id uuid not null references auth.users (id) on delete cascade default auth.uid();
alter table documents  add column user_id uuid not null references auth.users (id) on delete cascade default auth.uid();
alter table follow_ups add column user_id uuid not null references auth.users (id) on delete cascade default auth.uid();
alter table contacts   add column user_id uuid not null references auth.users (id) on delete cascade default auth.uid();

create index jobs_user_id_idx       on jobs (user_id);
create index documents_user_id_idx  on documents (user_id);
create index follow_ups_user_id_idx on follow_ups (user_id);
create index contacts_user_id_idx   on contacts (user_id);

-- notification_settings was a hardcoded singleton (id = 1). Make it one row per
-- user, keyed by user_id.
alter table notification_settings drop constraint singleton;
alter table notification_settings drop column id;
alter table notification_settings add column user_id uuid not null references auth.users (id) on delete cascade default auth.uid();
alter table notification_settings add primary key (user_id);

-- Replace the permissive dev policies with authenticated-only, owner-scoped ones.
-- (select auth.uid()) is evaluated once per statement (initplan), not per row.
drop policy anon_all on jobs;
drop policy anon_all on documents;
drop policy anon_all on follow_ups;
drop policy anon_all on contacts;
drop policy anon_all on notification_settings;

create policy own_rows on jobs                  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on documents             for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on follow_ups            for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on contacts              for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on notification_settings for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The anon role no longer reads/writes app data (0001 granted it `all`).
-- Authenticated keeps the grants from 0001.
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;

-- Storage: uploaded files are private to their uploader. storage.objects.owner
-- is set to the authenticated user's id automatically on upload.
drop policy documents_anon_all on storage.objects;
create policy documents_own on storage.objects for all to authenticated
  using (bucket_id = 'documents' and owner = (select auth.uid()))
  with check (bucket_id = 'documents' and owner = (select auth.uid()));

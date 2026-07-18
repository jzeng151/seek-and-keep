-- Demo data ported from the design's DCLogic `state`.
-- Reference "today" is 2026-07-08 (Tuesday). All times are UTC so display formatting
-- (which formats in UTC) reproduces the mock exactly. Set VITE_APP_NOW=2026-07-08T12:00:00Z.

-- Demo user -----------------------------------------------------------------
-- A local-only auth user so seeded data has an owner and tests can sign in
-- (demo@local.test / password123). Setting the JWT claim below makes
-- `default auth.uid()` resolve to this user, so the data inserts that follow
-- don't need to list user_id.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-4000-8000-0000000000aa',
  'authenticated', 'authenticated', 'demo@local.test',
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}', '{}',
  '', '', '', ''
);

insert into auth.identities (
  provider_id, user_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
) values (
  '00000000-0000-4000-8000-0000000000aa',
  '00000000-0000-4000-8000-0000000000aa',
  '{"sub":"00000000-0000-4000-8000-0000000000aa","email":"demo@local.test"}',
  'email', now(), now(), now()
);

set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000aa"}';

-- Documents -----------------------------------------------------------------
insert into documents (id, type, name, role) values
  ('10000000-0000-4000-8000-000000000001', 'resume', 'Senior Product Designer', 'Product'),
  ('10000000-0000-4000-8000-000000000002', 'resume', 'Design Engineer', 'Eng-adjacent'),
  ('10000000-0000-4000-8000-000000000003', 'resume', 'Design Systems Focus', 'Systems'),
  ('10000000-0000-4000-8000-000000000004', 'resume', 'Generalist PD', 'Broad'),
  ('10000000-0000-4000-8000-000000000005', 'cover', 'Fintech / Series B', 'Fintech'),
  ('10000000-0000-4000-8000-000000000006', 'cover', 'Early-stage Startup', 'Startup'),
  ('10000000-0000-4000-8000-000000000007', 'cover', 'Design Systems', 'Systems');

-- Jobs (created_at descending → design's display order j2,j1,j8,j3,j4,j5,j7,j6) ---
insert into jobs (id, company, role, salary, location, status, updated_at,
                  notify_email, notify_text, resume_id, cover_id, next_label, next_urgency, created_at) values
  ('20000000-0000-4000-8000-000000000002', 'Figma', 'Sr. Product Designer', '$170–200k', 'Hybrid · SF',
     'Offer', '2026-07-05T11:02:00Z', true, false,
     '10000000-0000-4000-8000-000000000003', null, 'Email today · 3:00 PM', 'today', '2026-07-08T10:00:08Z'),
  ('20000000-0000-4000-8000-000000000001', 'Stripe', 'Product Designer', '$150–180k', 'Remote · US',
     'Interview', '2026-07-06T16:20:00Z', true, true,
     '10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000005', 'Text tomorrow · 10:00 AM', 'soon', '2026-07-08T10:00:07Z'),
  ('20000000-0000-4000-8000-000000000008', 'Retool', 'Design Engineer', '$158–188k', 'Remote · US',
     'Interview', '2026-07-04T13:30:00Z', true, false,
     '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000007', null, null, '2026-07-08T10:00:06Z'),
  ('20000000-0000-4000-8000-000000000003', 'Linear', 'Design Engineer', '$160–190k', 'Remote · Global',
     'Applied', '2026-06-28T09:15:00Z', true, false,
     '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000006', 'Follow up Fri · 9:00 AM', 'soon', '2026-07-08T10:00:05Z'),
  ('20000000-0000-4000-8000-000000000004', 'Vercel', 'Product Designer', '$155–185k', 'Remote · US',
     'Phone screen', '2026-07-03T14:10:00Z', true, false,
     '10000000-0000-4000-8000-000000000001', null, 'Check in Jul 12', 'later', '2026-07-08T10:00:04Z'),
  ('20000000-0000-4000-8000-000000000005', 'Ramp', 'Product Designer', '$150–180k', 'Hybrid · NYC',
     'Applied', '2026-07-02T18:05:00Z', false, false,
     null, null, null, null, '2026-07-08T10:00:03Z'),
  ('20000000-0000-4000-8000-000000000007', 'Notion', 'Product Designer', '$150–175k', 'Hybrid · NYC',
     'Ghosted', '2026-06-20T14:40:00Z', false, false,
     '10000000-0000-4000-8000-000000000004', null, null, null, '2026-07-08T10:00:02Z'),
  ('20000000-0000-4000-8000-000000000006', 'Airtable', 'Sr. Product Designer', '$165–195k', 'Remote · US',
     'Saved', '2026-07-01T17:00:00Z', false, false,
     null, null, null, null, '2026-07-08T10:00:01Z');

-- Contacts ------------------------------------------------------------------
insert into contacts (job_id, name, role, email, position) values
  ('20000000-0000-4000-8000-000000000002', 'Sarah Chen', 'Hiring Manager', 'sarah@figma.com', 0),
  ('20000000-0000-4000-8000-000000000002', 'Leo Kim', 'Recruiter', 'leo@figma.com', 1),
  ('20000000-0000-4000-8000-000000000002', 'Ivy Wu', 'Designer', 'ivy@figma.com', 2),
  ('20000000-0000-4000-8000-000000000001', 'Maya Lin', 'Recruiter', 'maya@stripe.com', 0),
  ('20000000-0000-4000-8000-000000000001', 'Dev Patel', 'Hiring Manager', 'dev@stripe.com', 1),
  ('20000000-0000-4000-8000-000000000008', 'Sam Ito', 'Hiring Manager', 'sam@retool.com', 0),
  ('20000000-0000-4000-8000-000000000003', 'Ana Ruiz', 'Recruiter', 'ana@linear.app', 0),
  ('20000000-0000-4000-8000-000000000004', 'Tom Reyes', 'Recruiter', 'tom@vercel.com', 0),
  ('20000000-0000-4000-8000-000000000005', 'Jordan Fox', 'Recruiter', 'jordan@ramp.com', 0),
  ('20000000-0000-4000-8000-000000000007', 'Priya Nair', 'Recruiter', 'priya@notion.so', 0);

-- Follow-ups (ordered by due_at → hero is the earliest / "today" one) ---------
insert into follow_ups (job_id, action, detail, channel, due_at, timing) values
  ('20000000-0000-4000-8000-000000000002', 'Email Sarah Chen', 'Thank-you note after onsite', 'email', '2026-07-08T15:00:00Z', 'sameday'),
  ('20000000-0000-4000-8000-000000000001', 'Text Maya Lin', 'Confirm interview slot', 'text', '2026-07-09T10:00:00Z', '1day'),
  ('20000000-0000-4000-8000-000000000003', 'Follow up with Ana', 'No reply in 7 days', 'email', '2026-07-10T09:00:00Z', '1day'),
  ('20000000-0000-4000-8000-000000000004', 'Check in with Tom', 'After phone screen', 'email', '2026-07-12T09:00:00Z', '2day');

-- Notification defaults ------------------------------------------------------
insert into notification_settings (timing, email, text) values ('1day', true, true);

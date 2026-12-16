# Seek and Keep: Job Application Tracker

A Svelte 5 + TypeScript app backed by Supabase. The signed-out home page is a five-scene
tour of jobs, listings, files, follow-ups and progress. Scroll, swipe or use the chapter
buttons and arrow keys. The tour honors reduced motion and has a pause control. The demo
only keeps changes in memory; signing in never imports demo data. The illustrations in
`public/art/tour` and fonts bundled by Vite need no outside image or font services.
Without Supabase environment variables, `npm run dev` serves just the public tour and
explains that accounts are unavailable when a visitor tries to sign in.

The private dashboard includes search, filters, eight updatable stages and a follow-up queue.
Jobs marked Saved are counted separately from applications sent. Schedule a follow-up in
local time, add a contact and an editable conversation note, mark it done, or snooze it by one
calendar day. An overdue item moves to tomorrow. **No email or SMS is sent.** The notification
controls save preferences only. On phones, switch between Applications and Follow-ups.

Documents (reusable résumés & cover letters) may optionally carry an uploaded file (PDF or
DOCX, max 5 MB), stored in a private **Supabase Storage** bucket named `documents`;
desktop PDFs open in an in-app viewer. DOCX and files on narrow screens open in a new tab.
Access uses a short-lived signed URL. Open a job to edit its description or attach documents.

### Tailoring a résumé

- Open **Experience library** on the dashboard to add accomplishments and optional comma-separated
  skill tags. **Import résumé** accepts pasted text, a text-based PDF or a DOCX (max 5 MB). The
  browser reads the file locally; this is separate from uploading a file to Documents. Review the
  text, headings and bullet groups before saving. Multi-column layouts and custom list styles may
  need corrections. There is no OCR: paste the text for scans.
- Choose **Tailor résumé** on an application. **Add matches** adds bullets with words or tags in the
  saved job description without dropping manual choices. Matching runs locally and uses no AI.
  Select, reorder and edit the wording for that job only. Copy a single bullet, a list, one experience
  or all selected sections into Word or Google Docs. **Plain text** skips list formatting.
- **Save draft** and **Save as submitted** record independent, read-only versions of the selection.
  Saving as submitted records what you say you used. It doesn't send an application, change the job
  stage or capture subsequent edits in another app. Attach the final PDF separately in Documents.
  Deleting a library entry doesn't change saved selections. Reopen the job to browse its history.

**Auth:** the dashboard requires sign-in (Google OAuth + email/password via Supabase
Auth). Data is **per-user isolated** — every table carries a `user_id` and RLS scopes all
reads/writes to the signed-in user (`auth.uid()`), so no account can see another's data. The
anon/publishable key alone can't read anything. Sign-up is open (no allowlist); each account
gets its own private jobs, documents, follow-ups, and settings.

## Prerequisites

- Node 22.13+ or 24+ and npm (PDF.js requires a recent Node release)
- Docker (for the local Supabase stack)

## Setup

```bash
npm install
cp .env.example .env          # already points at the local stack

npm run db:start              # start Supabase (Docker) — first run pulls images
npm run db:reset              # apply migration + seed demo data
npm run db:types              # (optional) regenerate src/lib/database.types.ts
```

Only reset a disposable local database: `db:reset` replaces its contents.
For an existing local stack, use `npx supabase migration up --local` instead. Apply
`supabase/migrations/0003_experience_library.sql` to the hosted project before deploying the editor.
`npm run db:start` prints the API URL and anon key. This project shifts the default Supabase
ports **+1000** (API `55321`, DB `55322`, Studio `55323`) in `supabase/config.toml` so it can run
alongside another local Supabase project. `.env` is pre-filled with the standard local anon key.

## Run

```bash
npm run dev                   # http://localhost:5173
```

For demo and test runs, `VITE_APP_NOW` pins "today" to `2026-07-08` so the seeded follow-ups fall into the intended time buckets. Set `VITE_APP_NOW=2026-07-08T12:00:00Z` in `.env.test` alongside the local Supabase URL and public key for Playwright. Omit the time override in normal use.

## Tests (full pyramid)

| Command | Layer | Needs Supabase? |
| --- | --- | --- |
| `npm run test:unit` | Pure logic (stats, filtering, dates, theming, decorators) | no |
| `npm run test:component` | Svelte components & modals via Testing Library | no |
| `npm test` | unit + component | no |
| `npm run test:integration` | Data layer vs the real local DB | **yes** (`db:start`) |
| `npm run test:e2e` | Playwright end-to-end flows | **yes** (auto-resets the DB) |

```bash
npm test                                    # fast: unit + component
npm run db:start && npm run test:integration
npx playwright install chromium && npm run test:e2e
```

## Architecture

```
src/lib/
  logic/       Pure, framework-free functions (the unit-tested core):
               status, theme, dates (bucket derivation), stats, jobs (decorateJob/filter), followups
  data/        Supabase CRUD + row↔app mappers
  stores/      dashboard.svelte.ts — runes state, $derived display data, persisted actions
  components/  Presentational Svelte components (props + callbacks) + modals/
  tour/        Scroll and canvas animation, scene copy and the isolated example tracker
src/App.svelte Wires the store to the components
supabase/      migrations (schema, per-user RLS, private storage) and local demo seed
```

Stage changes and snoozes appear immediately. The dashboard saves repeated changes in
order and restores the last confirmed value on failure without closing an open note.
New jobs, follow-ups, and documents are added only after the insert succeeds.

## Notes

- **Auth + per-user RLS** — every table has a `user_id` (`0002_auth.sql`) and RLS scopes all
  access to `auth.uid()`; the anon role's grants are revoked, and the `documents` bucket is
  scoped to the object owner. Seeded demo data (and the local `demo@local.test` / `password123`
  user used by tests) is created in `seed.sql`. Google OAuth is configured in the Supabase
  dashboard for cloud (see below); local dev/tests use email/password.
- **Local `db reset` gotcha:** after `supabase db reset`, the Kong gateway keeps stale routing to
  the restarted auth/storage containers and returns 502 until bounced. The e2e global setup does
  this automatically; for a manual integration run, `docker restart supabase_kong_seek-and-keep`
  after a reset (or `npm run db:stop && npm run db:start`).
- Dates use real `timestamptz` columns; a pure util derives the today/soon/later buckets and
  display labels. (The dashboard header shows the calendar-correct weekday, which is why July 8
  2026 reads "Wednesday" rather than the mock's inconsistent "Tuesday".)
- File-upload limits (PDF/DOCX, 5 MB) are enforced client-side (`logic/documents.ts`); the
  bucket's own size cap is the only server backstop.
- Sending email/SMS and notification scheduling are out of scope — the UI records channel/timing
  preferences, as in the design.

### Google sign-in on Vercel

The browser that starts Google sign-in must return to the **same origin**. Supabase stores
the PKCE verifier there. If the redirect URL isn't allowed, Supabase can send the user to
the Site URL instead, where the app will ask them to sign in again.

In Supabase → Authentication → URL Configuration, allow the live site root
(`https://seek-and-keep.vercel.app/`) and the trusted preview roots
(`https://seek-and-keep-*-jzeng151s-projects.vercel.app/`). Keep the variant without
the trailing slash for existing previews. The deployment identifier comes **after**
`seek-and-keep`. Never allow all of `*.vercel.app`. These are hosted settings, not the
local Supabase configuration. For a smoke test, start in a fresh browser on a trusted
preview, sign in once with Google, and check that the dashboard opens on that same host
and survives a reload.

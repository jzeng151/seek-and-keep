# JobTrack — Job Application Dashboard

A single-page job-application tracker built with **Svelte 5 (runes) + Vite + TypeScript**, backed
by a **local Supabase** (Postgres) database. It is a faithful implementation of the
`Job Dashboard.dc.html` Claude Design: a stats overview, an "upcoming follow-ups" queue with a
hero next-up card, a filterable/searchable applications list, dark mode, and five modals
(view JD, attach documents, manage templates, add job, notification settings).

## Prerequisites

- Node 20+ and npm
- Docker (for the local Supabase stack)

## Setup

```bash
npm install
cp .env.example .env          # already points at the local stack

npm run db:start              # start Supabase (Docker) — first run pulls images
npm run db:reset              # apply migration + seed demo data
npm run db:types              # (optional) regenerate src/lib/database.types.ts
```

`npm run db:start` prints the API URL and anon key. This project shifts the default Supabase
ports **+1000** (API `55321`, DB `55322`, Studio `55323`) in `supabase/config.toml` so it can run
alongside another local Supabase project. `.env` is pre-filled with the standard local anon key.

## Run

```bash
npm run dev                   # http://localhost:5173
```

`VITE_APP_NOW` in `.env` pins "today" to `2026-07-08` so the seeded follow-ups reproduce the
design's today/soon/later buckets. Remove it to use the real clock.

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
src/App.svelte Wires the store to the components
supabase/      migration (schema + permissive RLS) and seed (ported demo data)
```

The design's React-flavoured `DCLogic` class was decomposed: computed values became pure
`logic/*` functions (heavily unit-tested), stateful bits became the runes store, and every
mutation persists to Supabase (optimistic local update, reload on failure).

## Notes

- **Single-user, no auth** — matches the design (no login screen). RLS is enabled with a
  permissive `using(true)` policy for local development; this is **not** production-safe.
- Dates use real `timestamptz` columns; a pure util derives the today/soon/later buckets and
  display labels. (The dashboard header shows the calendar-correct weekday, which is why July 8
  2026 reads "Wednesday" rather than the mock's inconsistent "Tuesday".)
- Sending email/SMS, notification scheduling, and résumé file uploads are out of scope — the UI
  records channel/timing preferences and references template names, as in the design.

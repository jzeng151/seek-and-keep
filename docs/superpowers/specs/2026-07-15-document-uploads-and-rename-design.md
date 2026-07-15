# Document uploads + `templates` → `documents` rename

Date: 2026-07-15

## Summary

Add optional file uploads (résumé / cover letter PDFs and Word .docx) to the
reusable document records, and rename the `templates` concept to `documents`
everywhere: the DB table, TypeScript types, data/store/component layer, modal,
and all user-facing copy.

This reverses the README's current "résumé file uploads are out of scope" note.

## Goals

- A document (formerly template) may optionally carry an uploaded file.
- Files are stored in Supabase Storage (works local and on hosted Supabase).
- Uploaded files can be viewed/downloaded from the Documents modal and from the
  JD modal's docs footer.
- The `templates` name is gone: table, types, files, methods, copy all say
  "document(s)".

## Non-goals

- No auth / per-user isolation (app stays single-user, permissive RLS).
- No server-side (edge-function) enforcement of the size/type rule.
- No file preview/thumbnail; view = open the file via signed URL.
- No versioning or replace-in-place beyond delete + re-add.

## Locked decisions

1. Storage: Supabase Storage bucket named `documents`.
2. File is **optional** alongside the existing `name` / `type` / `role` metadata.
3. Accept **PDF and DOCX**, max **5 MB**.
4. Rename is **full, including the DB table**. The `jobs.resume_id` /
   `jobs.cover_id` FK column names stay as-is (they just reference `documents`).
5. Bucket is **private**; view/download uses short-lived signed URLs.
6. Schema change is made by **editing `0001_init.sql`** in place (project is
   unshipped, single commit, DB already wiped), not a new migration.
7. View/download appears in **both** the Documents modal and the JD modal.

## Data model

Edit `supabase/migrations/0001_init.sql`:

- Rename the table `templates` → `documents` (keep columns `id`, `type`,
  `name`, `role`, `created_at`; keep the `type in ('resume','cover')` check).
- Add two nullable columns: `file_path text`, `file_name text`.
- `jobs.resume_id` / `jobs.cover_id` FKs reference `documents (id)` (on delete
  set null, unchanged behaviour). Rename the RLS policy target and the
  `enable row level security` / `create policy anon_all` lines to `documents`.
- Storage: create the bucket and a permissive object policy:
  ```sql
  insert into storage.buckets (id, name, public)
    values ('documents', 'documents', false)
    on conflict (id) do nothing;

  create policy documents_anon_all on storage.objects
    for all using (bucket_id = 'documents') with check (bucket_id = 'documents');
  ```

`supabase/seed.sql`: `insert into templates ...` → `insert into documents ...`
(the 7 demo rows keep `file_path`/`file_name` null; seeded rows have no files).

Regenerate `src/lib/database.types.ts` with `npm run db:types`.

## Types (`src/lib/types.ts`)

- `TemplateType` → `DocumentType` (`'resume' | 'cover'`, unchanged values).
- `Template` → `Document`, add `filePath: string | null`, `fileName: string | null`.

## Data layer

Rename `src/lib/data/templates.ts` → `src/lib/data/documents.ts`:

- `TemplateDraft` → `DocumentDraft` (`{ name, type, role }`, unchanged).
- `listDocuments()` — select from `documents`, ordered by `created_at`.
- `createDocument(draft, file?: File)` — when `file` is present: upload to
  `documents/<uuid>.<ext>` in the bucket, then insert the row with
  `file_path` + `file_name`; otherwise insert metadata only. Returns `Document`.
- `deleteDocument(id, filePath?: string | null)` — remove the storage object
  (if any) then delete the row (FK `on delete set null` clears job references).
- `signedUrl(path: string)` — `storage.from('documents').createSignedUrl(path, 60)`.

`src/lib/data/mappers.ts`: `rowToTemplate` → `rowToDocument`, mapping
`file_path` → `filePath`, `file_name` → `fileName`.

## Pure logic (`src/lib/logic/documents.ts`, new)

- `validateDocumentFile(file: File): string | null` — returns an error message
  or `null`. Rules: extension/mime in {pdf, docx}, size ≤ 5 MB. Framework-free,
  unit-tested (matches the `logic/` pattern).
- Small helpers as needed (`extensionOf`, `MAX_BYTES`, accepted-type list).

## Store (`src/lib/stores/dashboard.svelte.ts`)

- `templates` → `documents`; `draftTpl` → `draftDoc`; add
  `draftDocFile = $state<File | null>(null)`.
- `ModalType` `'templates'` → `'documents'`.
- `addTemplate` → `addDocument`: run `validateDocumentFile` first when a file is
  set; on error, set `this.error` and abort; else `createDocument(draft, file)`,
  append, reset draft + file.
- `removeTemplate` → `removeDocument(id)`: pass the doc's `filePath` to
  `deleteDocument`; null out `resumeId`/`coverId` on affected jobs (as today).
- `templateUses` → `documentUses`.
- `openDocument(filePath: string)`: `const url = await signedUrl(filePath)` then
  `window.open(url, '_blank')`.
- `decorateJob` dep param `templates` → `documents`.

## Decorated job (`src/lib/logic/jobs.ts`)

`DecorateDeps.templates` → `documents`. Extend `DecoratedJob` with
`resumeFilePath`, `resumeFileName`, `coverFilePath`, `coverFileName` (null when
no file), resolved from the attached document — so the JD modal can show View.

## Components

- `TemplatesModal.svelte` → `DocumentsModal.svelte`:
  - "Add a document" row gains a file `<input type="file" accept=".pdf,.docx">`;
    an inline validation error shows when the picked file is invalid.
  - Each existing row shows a filename badge + a **View** button when a file is
    attached (calls `onView(filePath)`); Delete unchanged.
  - Props gain `draftFile`, `onFile(file)`, `onView(filePath)`.
- `JdModal.svelte`: the docs footer résumé/cover chips get a **View** link when
  the underlying document has a file (`onView(filePath)`).
- `TopBar.svelte`: "Templates" → "Documents" (label, `templateCount` →
  `documentCount`, `onOpenTemplates` → `onOpenDocuments`).
- `App.svelte`: rewire modal id `'documents'`, the renamed store methods/props,
  and pass `onView` → `d.openDocument` to both modals.
- `AttachModal.svelte`: copy unchanged (still picks documents by name); no file
  UI (out of scope for this change).

## Copy / docs

- `README.md`: drop "résumé file uploads are out of scope"; document the new
  bucket, the 5 MB / PDF+DOCX rule, and the `documents` naming; update the
  architecture section.

## Tests (each layer stays green)

- Unit `tests/unit/documents.test.ts`: valid pdf, valid docx, wrong type,
  oversize → correct error/null.
- Component `TemplatesModal.test.ts` → `DocumentsModal.test.ts`: renders file
  badge + View when `fileName` set; invalid picked file shows the error and does
  not call `onAdd`; valid file + Add calls `onAdd`; View calls `onView(path)`.
  Rename the `templates` fixture → `documents` (add `filePath`/`fileName: null`)
  and update JobRow / ApplicationsList / JdModal test deps.
- Integration `tests/integration/data.test.ts`: `templates` → `documents`
  throughout; add a test that `createDocument` with a real `File` sets
  `file_path`, a signed URL resolves, and cleanup deletes the object.
- e2e `e2e/dashboard.spec.ts` + `supabase/seed.sql`: seed rename; existing
  attach test still passes; add an upload flow — open Documents, `setInputFiles`
  a tiny fixture PDF (`e2e/fixtures/sample.pdf`), assert it appears with View.

## Risks / limitations

- The 5 MB / type limit is enforced client-side; the bucket's 50 MiB cap is the
  only server backstop. Acceptable for a local, permissive, single-user app.
- Private bucket + permissive `storage.objects` policy is not production-safe
  (same posture as the existing `using(true)` table policies); real auth would
  replace it.
- `db reset` recreates the `documents` bucket via the migration insert; objects
  uploaded during a session are not seed data and are wiped with the volume.

## File-by-file change list

- `supabase/migrations/0001_init.sql` — table rename, columns, bucket, policies
- `supabase/seed.sql` — `templates` → `documents`
- `src/lib/database.types.ts` — regenerated
- `src/lib/types.ts` — `Document` / `DocumentType`
- `src/lib/data/documents.ts` (renamed from `templates.ts`) — CRUD + upload + signedUrl
- `src/lib/data/mappers.ts` — `rowToDocument`
- `src/lib/logic/documents.ts` (new) — `validateDocumentFile`
- `src/lib/logic/jobs.ts` — dep rename + decorated file fields
- `src/lib/stores/dashboard.svelte.ts` — rename + upload/validate/openDocument
- `src/lib/components/modals/DocumentsModal.svelte` (renamed) — file input + View
- `src/lib/components/modals/JdModal.svelte` — View links
- `src/lib/components/TopBar.svelte` — copy/props
- `src/App.svelte` — rewire
- `tests/unit/documents.test.ts` (new)
- `tests/component/DocumentsModal.test.ts` (renamed) + fixtures + affected deps
- `tests/integration/data.test.ts` — rename + upload test
- `e2e/dashboard.spec.ts` + `e2e/fixtures/sample.pdf` (new) — upload flow
- `README.md` — scope/architecture/naming

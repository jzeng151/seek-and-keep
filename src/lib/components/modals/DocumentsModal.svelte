<script lang="ts">
  import type { DocumentType } from '../../types'
  import type { DocumentDraft } from '../../data/documents'
  import { validateDocumentFile } from '../../logic/documents'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'
  import Trash from '@lucide/svelte/icons/trash-2'

  interface Row {
    id: string
    name: string
    role: string
    uses: string
    fileName: string | null
    filePath: string | null
  }
  interface Props {
    resumes: Row[]
    covers: Row[]
    draft: DocumentDraft
    saving?: boolean
    error?: string | null
    onName: (v: string) => void
    onType: (v: DocumentType) => void
    onRole: (v: string) => void
    onFile: (file: File | null) => void
    onAdd: () => void
    onRemove: (id: string) => void
    onView: (filePath: string, fileName: string) => void
    onClose: () => void
  }
  let { resumes, covers, draft, saving, error, onName, onType, onRole, onFile, onAdd, onRemove, onView, onClose }: Props =
    $props()

  let fileError = $state<string | null>(null)

  function handleFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0] ?? null
    if (file) {
      const err = validateDocumentFile(file)
      fileError = err
      onFile(err ? null : file)
    } else {
      fileError = null
      onFile(null)
    }
  }

  function handleAdd() {
    if (fileError || saving) return
    onAdd()
  }

  let confirming = $state<string | null>(null)
</script>

<Modal label="Documents" width={630} {onClose}>
  <DialogHeader title="Documents" subtitle="Keep a copy of each version you send." {onClose} />
  <div class="dialog-body">
    {#each [resumes, covers] as rows, i}
      <section>
        <h3 class="subheading">{i ? 'Cover letters' : 'Résumés'}</h3>
        {#each rows as doc (doc.id)}
          <div class="row">
            <div class="name">
              <strong>{doc.name}</strong>
              <span>{doc.role} · used by {doc.uses}</span>
              {#if doc.fileName}<span>{doc.fileName}</span>{/if}
            </div>
            {#if doc.fileName && doc.filePath}
              <button class="btn" onclick={() => onView(doc.filePath!, doc.fileName!)} aria-label="View file for {doc.name}">View</button>
            {/if}
            <button class="icon-btn" aria-label="Delete {i ? 'cover letter' : 'résumé'} {doc.name}" onclick={() => confirming = doc.id}>
              <Trash size={17} />
            </button>
          </div>
          {#if confirming === doc.id}
            <div class="confirm">
              <p>This deletes the document and removes it from {doc.uses}.</p>
              <button class="btn" onclick={() => confirming = null}>Cancel</button>
              <button class="btn delete" onclick={() => { confirming = null; onRemove(doc.id) }}>Confirm delete</button>
            </div>
          {/if}
        {:else}
          <p class="empty">No {i ? 'cover letters' : 'résumés'} yet.</p>
        {/each}
      </section>
    {/each}
  </div>
  <form onsubmit={(e) => { e.preventDefault(); handleAdd() }}>
    <h3 class="subheading">Add a document</h3>
    <div class="fields">
      <label class="field">Document name
        <input required pattern=".*\S.*" value={draft.name} oninput={(e) => onName(e.currentTarget.value)} placeholder="Design résumé" />
      </label>
      <label class="field">Document type
        <select value={draft.type} onchange={(e) => onType(e.currentTarget.value as DocumentType)}>
          <option value="resume">Résumé</option>
          <option value="cover">Cover letter</option>
        </select>
      </label>
      <label class="field">Role tag
        <input value={draft.role} oninput={(e) => onRole(e.currentTarget.value)} placeholder="Optional" />
      </label>
    </div>
    <div class="upload">
      <label class="field">Attach a file (PDF or DOCX, max 5 MB)
        {#key draft}<input type="file" accept=".pdf,.docx" onchange={handleFile} />{/key}
      </label>
      <button class="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Add'}</button>
    </div>
    {#if fileError || error}<p role="alert" class="alert">{fileError || error}</p>{/if}
  </form>
</Modal>

<style>
  .row, .upload, .confirm { display: flex; align-items: center; gap: 10px; }
  .row { padding: 10px 0; border-top: 1px solid var(--hairline); }
  .name { display: grid; flex: 1; min-width: 0; gap: 1px; }
  strong { font-size: 14px; font-weight: 650; }
  span, .empty { color: var(--muted); font-size: 13px; }
  .icon-btn { color: var(--danger); }
  .confirm { flex-wrap: wrap; padding-block: 12px; font-size: 14px; }
  .delete { color: var(--danger); }
  form { padding: 20px var(--pad); background: var(--surface-2); border-top: 1px solid var(--border); }
  .fields { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 12px; }
  .upload { margin-top: 14px; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; }
  .upload label { flex: 1 1 200px; }
  .field input[type=file] { font-size: 13px; padding: 7px; }
  input::file-selector-button { cursor: pointer; padding: 6px 10px; border: none; background: var(--chip); color: var(--ink); border-radius: 5px; }
  .alert { margin-top: 14px; }
  @media (max-width: 560px) {
    .fields { grid-template-columns: 1fr 1fr; }
    .fields label:first-child { grid-column: 1 / -1; }
    .row { gap: 4px; }
    .btn { padding-inline: 10px; }
  }
</style>

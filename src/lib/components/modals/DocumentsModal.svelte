<script lang="ts">
  import type { DocumentType } from '../../types'
  import type { DocumentDraft } from '../../data/documents'
  import { validateDocumentFile } from '../../logic/documents'
  import Modal from '../Modal.svelte'
  import { PRIMARY_BTN } from '../../styles'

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
    onName: (v: string) => void
    onType: (v: DocumentType) => void
    onRole: (v: string) => void
    onFile: (file: File | null) => void
    onAdd: () => void
    onRemove: (id: string) => void
    onView: (filePath: string, fileName: string) => void
    onClose: () => void
  }
  let { resumes, covers, draft, onName, onType, onRole, onFile, onAdd, onRemove, onView, onClose }: Props =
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
    if (fileError) return
    onAdd()
  }

  const sectionLabel = 'font-size:12px;font-weight:700;letter-spacing:.5px;color:var(--muted);margin-bottom:9px'
  const rowStyle = 'display:flex;align-items:center;gap:11px;padding:11px 13px;border:1px solid var(--border);border-radius:9px'
  const iconStyle = 'width:30px;height:30px;border-radius:8px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:14px;flex:none'
  const input = 'height:40px;padding:0 12px;border:1px solid var(--border-2);border-radius:9px;outline:none;background:var(--surface);color:var(--ink)'
  const badge = 'font-size:11px;font-weight:600;color:var(--muted);background:var(--chip);border:1px solid var(--border);border-radius:6px;padding:2px 7px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'
  const viewBtn = 'font-size:12px;color:var(--link);font-weight:600;padding:6px 4px'
</script>

<Modal label="Documents" width={600} {onClose}>
  <div style="padding:20px 24px;border-bottom:1px solid var(--hairline);display:flex;align-items:center">
    <div>
      <div style="font-size:16px;font-weight:700;color:var(--ink)">Documents</div>
      <div style="font-size:12.5px;color:var(--faint);margin-top:1px">Reusable résumés & cover letters to tailor per role</div>
    </div>
    <button onclick={onClose} aria-label="Close" style="margin-left:auto;font-size:20px;color:var(--muted);line-height:1;width:32px;height:32px"><span aria-hidden="true">✕</span></button>
  </div>
  <div style="padding:18px 24px;overflow:auto;flex:1">
    <div style={sectionLabel}>RÉSUMÉS</div>
    <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:20px">
      {#each resumes as t (t.id)}
        <div style={rowStyle}>
          <span aria-hidden="true" style={iconStyle}>📄</span>
          <span style="flex:1"><span style="display:block;font-size:13.5px;font-weight:600;color:var(--ink)">{t.name}</span><span style="display:block;font-size:11.5px;color:var(--faint)">{t.role} · used by {t.uses}</span></span>
          {#if t.fileName && t.filePath}
            <span style={badge} title={t.fileName}>{t.fileName}</span>
            <button onclick={() => onView(t.filePath!, t.fileName!)} aria-label="View file for {t.name}" style={viewBtn}>View</button>
          {/if}
          <button onclick={() => onRemove(t.id)} aria-label="Delete résumé {t.name}" style="font-size:12px;color:var(--danger);font-weight:600;padding:6px 4px">Delete</button>
        </div>
      {/each}
    </div>
    <div style={sectionLabel}>COVER LETTERS</div>
    <div style="display:flex;flex-direction:column;gap:7px">
      {#each covers as t (t.id)}
        <div style={rowStyle}>
          <span aria-hidden="true" style={iconStyle}>✎</span>
          <span style="flex:1"><span style="display:block;font-size:13.5px;font-weight:600;color:var(--ink)">{t.name}</span><span style="display:block;font-size:11.5px;color:var(--faint)">{t.role} · used by {t.uses}</span></span>
          {#if t.fileName && t.filePath}
            <span style={badge} title={t.fileName}>{t.fileName}</span>
            <button onclick={() => onView(t.filePath!, t.fileName!)} aria-label="View file for {t.name}" style={viewBtn}>View</button>
          {/if}
          <button onclick={() => onRemove(t.id)} aria-label="Delete cover letter {t.name}" style="font-size:12px;color:var(--danger);font-weight:600;padding:6px 4px">Delete</button>
        </div>
      {/each}
    </div>
  </div>
  <div style="padding:16px 24px;border-top:1px solid var(--hairline);background:var(--surface-2)">
    <div style={sectionLabel}>ADD A DOCUMENT</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <input value={draft.name} oninput={(e) => onName(e.currentTarget.value)} aria-label="Document name" placeholder="e.g. Senior PD — Fintech" style="flex:1;min-width:160px;{input}" />
      <select value={draft.type} onchange={(e) => onType(e.currentTarget.value as DocumentType)} aria-label="Document type" style="height:40px;padding:0 10px;border:1px solid var(--border-2);border-radius:9px;background:var(--surface);outline:none;color:var(--ink-2)">
        <option value="resume">Résumé</option>
        <option value="cover">Cover letter</option>
      </select>
      <input value={draft.role} oninput={(e) => onRole(e.currentTarget.value)} aria-label="Role tag" placeholder="role tag" style="width:120px;{input}" />
      <input type="file" accept=".pdf,.docx" onchange={handleFile} aria-label="Attach a file (PDF or DOCX, max 5 MB)" style="font-size:12px;color:var(--ink-2);max-width:210px" />
      <button onclick={handleAdd} style="height:40px;padding:0 16px;border-radius:9px;font-size:13px;font-weight:700;{PRIMARY_BTN}">Add</button>
    </div>
    {#if fileError}
      <div role="alert" style="margin-top:8px;font-size:12px;color:var(--danger)">{fileError}</div>
    {/if}
  </div>
</Modal>

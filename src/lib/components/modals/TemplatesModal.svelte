<script lang="ts">
  import type { TemplateType } from '../../types'
  import type { TemplateDraft } from '../../data/templates'
  import Modal from '../Modal.svelte'
  import { PRIMARY_BTN } from '../../styles'

  interface Row {
    id: string
    name: string
    role: string
    uses: string
  }
  interface Props {
    resumes: Row[]
    covers: Row[]
    draft: TemplateDraft
    onName: (v: string) => void
    onType: (v: TemplateType) => void
    onRole: (v: string) => void
    onAdd: () => void
    onRemove: (id: string) => void
    onClose: () => void
  }
  let { resumes, covers, draft, onName, onType, onRole, onAdd, onRemove, onClose }: Props = $props()

  const sectionLabel = 'font-size:12px;font-weight:700;letter-spacing:.5px;color:var(--muted);margin-bottom:9px'
  const rowStyle = 'display:flex;align-items:center;gap:11px;padding:11px 13px;border:1px solid var(--border);border-radius:9px'
  const iconStyle = 'width:30px;height:30px;border-radius:8px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:14px;flex:none'
  const input = 'height:40px;padding:0 12px;border:1px solid var(--border-2);border-radius:9px;outline:none;background:var(--surface);color:var(--ink)'
</script>

<Modal label="Document templates" width={600} {onClose}>
  <div style="padding:20px 24px;border-bottom:1px solid var(--hairline);display:flex;align-items:center">
    <div>
      <div style="font-size:16px;font-weight:700;color:var(--ink)">Document templates</div>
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
          <button onclick={() => onRemove(t.id)} aria-label="Delete résumé template {t.name}" style="font-size:12px;color:var(--danger);font-weight:600;padding:6px 4px">Delete</button>
        </div>
      {/each}
    </div>
    <div style={sectionLabel}>COVER LETTERS</div>
    <div style="display:flex;flex-direction:column;gap:7px">
      {#each covers as t (t.id)}
        <div style={rowStyle}>
          <span aria-hidden="true" style={iconStyle}>✎</span>
          <span style="flex:1"><span style="display:block;font-size:13.5px;font-weight:600;color:var(--ink)">{t.name}</span><span style="display:block;font-size:11.5px;color:var(--faint)">{t.role} · used by {t.uses}</span></span>
          <button onclick={() => onRemove(t.id)} aria-label="Delete cover letter template {t.name}" style="font-size:12px;color:var(--danger);font-weight:600;padding:6px 4px">Delete</button>
        </div>
      {/each}
    </div>
  </div>
  <div style="padding:16px 24px;border-top:1px solid var(--hairline);background:var(--surface-2)">
    <div style={sectionLabel}>ADD A TEMPLATE</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <input value={draft.name} oninput={(e) => onName(e.currentTarget.value)} aria-label="Template name" placeholder="e.g. Senior PD — Fintech" style="flex:1;min-width:160px;{input}" />
      <select value={draft.type} onchange={(e) => onType(e.currentTarget.value as TemplateType)} aria-label="Template type" style="height:40px;padding:0 10px;border:1px solid var(--border-2);border-radius:9px;background:var(--surface);outline:none;color:var(--ink-2)">
        <option value="resume">Résumé</option>
        <option value="cover">Cover letter</option>
      </select>
      <input value={draft.role} oninput={(e) => onRole(e.currentTarget.value)} aria-label="Role tag" placeholder="role tag" style="width:120px;{input}" />
      <button onclick={onAdd} style="height:40px;padding:0 16px;border-radius:9px;font-size:13px;font-weight:700;{PRIMARY_BTN}">Add</button>
    </div>
  </div>
</Modal>

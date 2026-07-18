<script lang="ts">
  import type { Status } from '../../types'
  import type { JobDraft } from '../../data/jobs'
  import Modal from '../Modal.svelte'
  import { PRIMARY_BTN, GHOST_BTN } from '../../styles'

  interface Props {
    draft: JobDraft
    statuses: readonly Status[]
    onField: (field: keyof JobDraft, value: string) => void
    onAdd: () => void
    onClose: () => void
  }
  let { draft, statuses, onField, onAdd, onClose }: Props = $props()

  const labelText = 'display:block;font-size:12px;font-weight:600;color:var(--muted);margin-bottom:5px'
  const input = 'width:100%;height:40px;padding:0 12px;border:1px solid var(--border-2);border-radius:9px;outline:none;background:var(--surface);color:var(--ink)'
</script>

<Modal label="Add a job" width={520} {onClose}>
  <div style="padding:20px 24px;border-bottom:1px solid var(--hairline);display:flex;align-items:center">
    <div style="font-size:16px;font-weight:700;color:var(--ink)">Add a job</div>
    <button onclick={onClose} aria-label="Close" style="margin-left:auto;font-size:20px;color:var(--muted);line-height:1;width:32px;height:32px"><span aria-hidden="true">✕</span></button>
  </div>
  <div style="padding:20px 24px;display:flex;flex-direction:column;gap:13px">
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <label style="flex:1;min-width:140px"><span style={labelText}>Company</span><input value={draft.company} oninput={(e) => onField('company', e.currentTarget.value)} placeholder="Acme" style={input} /></label>
      <label style="flex:1;min-width:140px"><span style={labelText}>Role</span><input value={draft.role} oninput={(e) => onField('role', e.currentTarget.value)} placeholder="Product Designer" style={input} /></label>
    </div>
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <label style="flex:1;min-width:140px"><span style={labelText}>Salary range</span><input value={draft.salary} oninput={(e) => onField('salary', e.currentTarget.value)} placeholder="$150–180k" style={input} /></label>
      <label style="flex:1;min-width:140px"><span style={labelText}>Location</span><input value={draft.location} oninput={(e) => onField('location', e.currentTarget.value)} placeholder="Remote (US)" style={input} /></label>
    </div>
    <label><span style={labelText}>Status</span>
      <select value={draft.status} onchange={(e) => onField('status', e.currentTarget.value)} style="width:100%;height:40px;padding:0 10px;border:1px solid var(--border-2);border-radius:9px;background:var(--surface);outline:none;color:var(--ink-2)">
        {#each statuses as s (s)}
          <option value={s}>{s}</option>
        {/each}
      </select>
    </label>
    <label><span style={labelText}>Job description <span style="font-weight:400;color:var(--faint)">(optional)</span></span>
      <textarea value={draft.jd} oninput={(e) => onField('jd', e.currentTarget.value)} placeholder="Paste or write the job description…" style="width:100%;min-height:96px;resize:vertical;padding:10px 12px;border:1px solid var(--border-2);border-radius:9px;outline:none;background:var(--surface);color:var(--ink);font-size:14px;line-height:1.6;font-family:inherit"></textarea>
    </label>
  </div>
  <div style="padding:16px 24px;border-top:1px solid var(--hairline);display:flex;gap:10px;justify-content:flex-end;background:var(--surface-2)">
    <button onclick={onClose} style="height:40px;padding:0 16px;border-radius:9px;font-size:13px;font-weight:600;{GHOST_BTN}">Cancel</button>
    <button onclick={onAdd} style="height:40px;padding:0 18px;border-radius:9px;font-size:13px;font-weight:700;{PRIMARY_BTN}">Add job</button>
  </div>
</Modal>

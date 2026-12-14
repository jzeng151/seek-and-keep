<script lang="ts">
  import type { Status } from '../../types'
  import type { JobDraft } from '../../data/jobs'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'

  interface Props {
    draft: JobDraft
    statuses: readonly Status[]
    onField: (field: keyof JobDraft, value: string) => void
    onAdd: () => void
    error?: string | null
    saving?: boolean
    onClose: () => void
  }
  let { draft, statuses, onField, onAdd, error, saving, onClose }: Props = $props()

</script>

<Modal label="Add a job" width={550} {onClose}>
  <DialogHeader title="Add a job" subtitle="Only the company name is required." {onClose} />
  <form onsubmit={(e) => { e.preventDefault(); if (!saving) onAdd() }}>
    <div class="dialog-body">
      <label class="field">Company
        <input required pattern=".*\S.*" value={draft.company} oninput={(e) => onField('company', e.currentTarget.value)} placeholder="Acme" />
      </label>
      <label class="field">Role
        <input value={draft.role} oninput={(e) => onField('role', e.currentTarget.value)} placeholder="Product Designer" />
      </label>
      <label class="field">Salary range
        <input value={draft.salary} oninput={(e) => onField('salary', e.currentTarget.value)} placeholder="$150–180k" />
      </label>
      <label class="field">Location
        <input value={draft.location} oninput={(e) => onField('location', e.currentTarget.value)} placeholder="Remote (US)" />
      </label>
      <label class="field wide">Status
        <select value={draft.status} onchange={(e) => onField('status', e.currentTarget.value)}>
          {#each statuses as status}<option value={status}>{status}</option>{/each}
        </select>
      </label>
      <label class="field wide">Job description
        <textarea rows="5" value={draft.jd} oninput={(e) => onField('jd', e.currentTarget.value)} placeholder="Paste or write the job description…"></textarea>
      </label>
      {#if error}<p role="alert" class="wide alert">{error}</p>{/if}
    </div>
    <div class="dialog-actions">
      <button class="btn" type="button" onclick={onClose}>Cancel</button>
      <button class="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Add job'}</button>
    </div>
  </form>
</Modal>

<style>
  .dialog-body { grid-template-columns: repeat(auto-fit, minmax(min(185px, 100%), 1fr)); }
  .wide { grid-column: 1 / -1; }
</style>

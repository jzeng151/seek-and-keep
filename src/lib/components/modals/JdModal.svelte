<script lang="ts">
  import type { DecoratedJob } from '../../logic/jobs'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'

  interface Props {
    job: DecoratedJob
    error?: string | null
    saving?: boolean
    onClose: () => void
    onAttach: () => void
    onTailor: () => void
    onView: (filePath: string, fileName: string) => void
    onSaveJd: (text: string) => Promise<boolean>
  }
  let { job, error, saving, onClose, onAttach, onTailor, onView, onSaveJd }: Props = $props()

  let editing = $state(false)
  let text = $state('')

  function startEdit() {
    text = job.jdRaw
    editing = true
  }
  async function save() {
    if (await onSaveJd(text)) editing = false
  }
  function cancel() {
    editing = false
  }

</script>

<Modal label="Job description" width={620} {onClose}>
  <DialogHeader title={job.role === '—' ? job.company : job.role} subtitle="{job.company} · {job.metaLine}" closeLabel="Close job description" {onClose} />
  <div class="dialog-body">
    <div class="line">
      <span class="status" style={job.statusStyle}>{job.statusLabel}</span>
      {#if editing}
        <button class="btn" disabled={saving} onclick={cancel}>Cancel</button>
        <button class="btn primary" disabled={saving} onclick={save}>{saving ? 'Saving…' : 'Save'}</button>
      {:else}
        <button class="btn" onclick={startEdit}>Edit description</button>
      {/if}
    </div>
    {#if error}<div class="alert" role="alert">{error}</div>{/if}
    {#if editing}
      <label class="field">Job description<textarea readonly={saving} rows="9" bind:value={text} placeholder="Paste or write the job description…"></textarea></label>
    {:else}
      <p>{job.jdFull}</p>
    {/if}
    <div class="files">
      <h3 class="subheading">Documents</h3>
      <div class="line">
        {job.resumeChipLabel}
        {#if job.resumeFilePath}
          <button class="btn" onclick={() => onView(job.resumeFilePath!, job.resumeFileName ?? '')} aria-label="View résumé file">View</button>
        {/if}
      </div>
      <div class="line">
        {job.coverChipLabel}
        {#if job.coverFilePath}
          <button class="btn" onclick={() => onView(job.coverFilePath!, job.coverFileName ?? '')} aria-label="View cover letter file">View</button>
        {/if}
      </div>
    </div>
  </div>
  {#if !editing}
    <div class="dialog-actions">
      <button class="btn" onclick={onAttach}>Attach documents</button>
      <button class="btn primary" onclick={onTailor}>Tailor résumé</button>
    </div>
  {/if}
</Modal>

<style>
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; }
  .status { margin-right: auto; font-size: 13px; border-radius: 18px; padding: 5px 12px; font-weight: 650; }
  p { line-height: 1.65; font-size: 1rem; color: var(--ink-2); white-space: pre-wrap; }
  .files { padding-top: 18px; border-top: 1px solid var(--hairline); }
  .files .line { justify-content: space-between; color: var(--muted); min-height: 32px; }
</style>

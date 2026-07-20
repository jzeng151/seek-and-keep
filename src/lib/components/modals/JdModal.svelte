<script lang="ts">
  import type { DecoratedJob } from '../../logic/jobs'
  import Modal from '../Modal.svelte'
  import { PRIMARY_BTN, GHOST_BTN } from '../../styles'

  interface Props {
    job: DecoratedJob
    onClose: () => void
    onAttach: () => void
    onView: (filePath: string, fileName: string) => void
    onSaveJd: (text: string) => void
  }
  let { job, onClose, onAttach, onView, onSaveJd }: Props = $props()

  let editing = $state(false)
  let text = $state('')

  function startEdit() {
    text = job.jdRaw
    editing = true
  }
  function save() {
    onSaveJd(text)
    editing = false
  }
  function cancel() {
    editing = false
  }

  const smallBtn = 'height:32px;padding:0 12px;border-radius:8px;font-size:12.5px;font-weight:700'
</script>

<Modal label="Job description" width={640} {onClose}>
  <div style="padding:22px 26px;border-bottom:1px solid var(--hairline);display:flex;align-items:flex-start;gap:14px">
    <div
      aria-hidden="true"
      style="width:44px;height:44px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;color:var(--muted);background:var(--chip);border:1px solid var(--border)"
    >
      {job.initials}
    </div>
    <div style="flex:1">
      <div style="font-size:18px;font-weight:700;letter-spacing:-.3px;color:var(--ink)">{job.role}</div>
      <div style="font-size:13px;color:var(--faint);margin-top:2px">{job.company} · {job.metaLine}</div>
    </div>
    <span style="font-size:12px;font-weight:700;padding:4px 12px;border-radius:20px;{job.statusStyle}">{job.statusLabel}</span>
    <button
      onclick={onClose}
      aria-label="Close job description"
      style="font-size:20px;color:var(--muted);line-height:1;margin-left:4px;width:32px;height:32px"
      ><span aria-hidden="true">✕</span></button
    >
  </div>

  <div style="padding:14px 26px 0;display:flex;align-items:center;justify-content:flex-end;gap:8px">
    {#if editing}
      <button onclick={cancel} style="{smallBtn};{GHOST_BTN}">Cancel</button>
      <button onclick={save} style="{smallBtn};{PRIMARY_BTN}">Save</button>
    {:else}
      <button onclick={startEdit} style="{smallBtn};{GHOST_BTN}">Edit description</button>
    {/if}
  </div>

  {#if editing}
    <div style="padding:12px 26px 22px">
      <textarea
        bind:value={text}
        aria-label="Job description"
        placeholder="Paste or write the job description…"
        style="width:100%;min-height:260px;resize:vertical;padding:12px 14px;border:1px solid var(--border-2);border-radius:10px;outline:none;background:var(--surface);color:var(--ink);font-size:14px;line-height:1.7;font-family:inherit"
      ></textarea>
    </div>
  {:else}
    <div style="padding:12px 26px 22px;overflow:auto;font-size:14px;line-height:1.72;color:var(--ink-2);white-space:pre-line">{job.jdFull}</div>
  {/if}

  <div style="padding:16px 26px;border-top:1px solid var(--hairline);display:flex;align-items:center;gap:10px;background:var(--surface-2);flex-wrap:wrap">
    <span style="font-size:12.5px;color:var(--faint)">Docs:</span>
    <span style="font-size:12.5px;font-weight:600;color:var(--ink-2)">{job.resumeChipLabel}</span>
    {#if job.resumeFilePath}
      <button onclick={() => onView(job.resumeFilePath!, job.resumeFileName ?? '')} aria-label="View résumé file" style="font-size:12.5px;font-weight:700;color:var(--link)">View</button>
    {/if}
    <span aria-hidden="true" style="color:var(--border-2)">·</span>
    <span style="font-size:12.5px;font-weight:600;color:var(--ink-2)">{job.coverChipLabel}</span>
    {#if job.coverFilePath}
      <button onclick={() => onView(job.coverFilePath!, job.coverFileName ?? '')} aria-label="View cover letter file" style="font-size:12.5px;font-weight:700;color:var(--link)">View</button>
    {/if}
    <button onclick={onAttach} style="margin-left:auto;font-size:12.5px;font-weight:700;color:var(--link)">Attach documents ›</button>
  </div>
</Modal>

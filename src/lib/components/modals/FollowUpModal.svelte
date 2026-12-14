<script lang="ts">
  import type { FollowUpDraft } from '../../data/followUps'
  import type { Channel, Job, Notif } from '../../types'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'

  interface Props {
    jobs: Job[]
    defaults: Notif
    now: Date
    saving: boolean
    error: string | null
    onAdd: (draft: FollowUpDraft) => void
    onClose: () => void
  }
  let { jobs, defaults, now, saving, error, onAdd, onClose }: Props = $props()
  let jobId = $state('')
  let action = $state('')
  let contact = $state('')
  let channel = $derived<Channel | ''>(defaults.email ? 'email' : defaults.text ? 'text' : '')
  let detail = $state('')
  let due = $state('')
  const earliest = $derived(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16))

  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (!action.trim() || !jobId || !due || !channel || saving) return
    onAdd({
      jobId,
      action: [action.trim(), contact.trim()].filter(Boolean).join(' · '),
      detail: detail.trim(),
      dueAt: new Date(due).toISOString(),
      channel, timing: defaults.timing,
    })
  }
</script>

<Modal label="Add follow-up" width={510} {onClose}>
  <DialogHeader title="Add follow-up" subtitle="This appears on your dashboard. No messages are sent." {onClose} />
  <form onsubmit={submit}>
    <div class="dialog-body">
      <label class="field">Application
        <select required bind:value={jobId}>
          <option value="" disabled>Choose a job</option>
          {#each jobs as job (job.id)}
            <option value={job.id}>{job.company} · {job.role}</option>
          {/each}
        </select>
      </label>
      <label class="field">Action<input required pattern=".*\S.*" placeholder="Send a thank-you note" bind:value={action} /></label>
      <label class="field">Contact (optional)
        <input placeholder="Who are you following up with?" autocomplete="off" bind:value={contact} />
      </label>
      <label class="field">Due date and time<input required type="datetime-local" min={earliest} bind:value={due} /></label>
      <label class="field">How will you follow up?
        <select required bind:value={channel}>
          <option value="" disabled>Choose a method</option>
          <option value="email">Email</option>
          <option value="text">Text</option>
        </select>
      </label>
      <label class="field">Conversation note (optional)
        <textarea rows="3" placeholder="What did you talk about?" bind:value={detail}></textarea>
      </label>
      {#if error}<p role="alert" class="alert">{error}</p>{/if}
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn" onclick={onClose}>Cancel</button>
      <button class="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Schedule'}</button>
    </div>
  </form>
</Modal>

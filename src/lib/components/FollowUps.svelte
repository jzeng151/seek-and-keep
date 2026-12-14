<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import Plus from '@lucide/svelte/icons/plus'
  import Sliders from '@lucide/svelte/icons/sliders-horizontal'
  import Mail from '@lucide/svelte/icons/mail'
  import MessageSquare from '@lucide/svelte/icons/message-square'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import type { DecoratedFollowUp } from '../logic/followups'
  import Modal from './Modal.svelte'
  import DialogHeader from './DialogHeader.svelte'

  interface Props {
    hero: DecoratedFollowUp | null
    queue: DecoratedFollowUp[]
    dueCount: number
    allCaughtUp: boolean
    onDone: (id: string) => void
    onSnooze: (id: string) => void
    onOpenJob: (jobId: string) => void
    onOpenSettings: () => void
    onAdd: () => void
    onSaveNote: (id: string, detail: string) => Promise<boolean>
  }
  let { hero: liveHero, queue: liveQueue, dueCount, allCaughtUp, onDone, onSnooze, onOpenJob, onOpenSettings, onAdd, onSaveNote }: Props = $props()
  let expanded = $state<string | null>(null)
  let editor = $state<{ id: string; text: string; hero: Props['hero']; queue: Props['queue'] } | null>(null)
  // Keep the dialog's host mounted if a pending snooze rolls back. Show the
  // latest order as soon as the draft closes, without moving the native dialog.
  const hero = $derived(editor?.hero ?? liveHero)
  const queue = $derived(editor?.queue ?? liveQueue)
  let saving = $state(false)
  let failed = $state(false)

  function closeEditor() {
    if (saving) return
    editor = null
    failed = false
  }

  async function saveNote(event: SubmitEvent) {
    event.preventDefault()
    if (!editor || saving) return
    saving = true
    failed = false
    try {
      if (await onSaveNote(editor.id, editor.text.trim())) editor = null
      else failed = true
    } finally {
      saving = false
    }
  }
</script>

{#snippet actions(item: DecoratedFollowUp)}
  {#if item.detail}<p class="note">{item.detail}</p>{/if}
  <div class="actions">
    <button class="btn primary" onclick={() => onDone(item.id)}><Check size={16} />{item.primaryLabel}</button>
    <button class="btn" onclick={() => onSnooze(item.id)}>Snooze 1 day</button>
    <button class="link" aria-haspopup="dialog" onclick={() => editor = { id: item.id, text: item.detail, hero, queue }}>
      {item.detail ? 'Edit note' : 'Add note'}
    </button>
    <button class="link" onclick={() => onOpenJob(item.jobId)}>View job</button>
  </div>
  {#if editor?.id === item.id}
    <Modal label="{item.detail ? 'Edit' : 'Add'} note for {item.action}" width={460} onClose={closeEditor}>
      <DialogHeader title={item.action} subtitle={item.company} onClose={closeEditor} />
      <form onsubmit={saveNote}>
        <div class="dialog-body">
          <label class="field">Conversation note
            <textarea rows="5" readonly={saving} bind:value={editor.text} placeholder="What did you talk about?"></textarea>
          </label>
          {#if failed}<p class="alert" role="alert">Couldn’t save your note. Try again.</p>{/if}
        </div>
        <div class="dialog-actions">
          <button type="button" class="btn" disabled={saving} onclick={closeEditor}>Cancel</button>
          <button class="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save note'}</button>
        </div>
      </form>
    </Modal>
  {/if}
{/snippet}

<section aria-labelledby="follow-title">
  <div class="heading">
    <h2 id="follow-title">Follow-ups <span>{dueCount}</span></h2>
    <button class="icon-btn" onclick={onOpenSettings} aria-label="Notification settings" title="Notification settings"><Sliders size={18} /></button>
  </div>
  <div class="agenda">
    <img src="/art/tour/window.webp" alt="" width="960" height="768" />
    {#if hero}
      <div class="next" aria-live="polite">
        <p class="when">NEXT UP · {hero.heroWhen}</p>
        <h3>{hero.action}</h3>
        <p>{hero.company}</p>
        {@render actions(hero)}
      </div>
      {#each queue as item (item.id)}
        <span hidden id="due-{item.id}">{item.whenText}</span>
        <button class="item" aria-describedby="due-{item.id}" aria-expanded={expanded === item.id}
          onclick={() => expanded = expanded === item.id ? null : item.id}>
          {#if item.channel === 'email'}<Mail size={17} />{:else}<MessageSquare size={17} />{/if}
          <span><strong>{item.action}</strong> {item.company}</span>
          <b style={item.whenChipStyle}>{item.whenShort}</b>
          <ChevronDown size={15} />
        </button>
        {#if expanded === item.id}
          <div class="detail" role="group" aria-label={item.action}>
            <p>{item.whenText}</p>
            {@render actions(item)}
          </div>
        {/if}
      {/each}
    {:else if allCaughtUp}
      <div class="next"><h3>All caught up</h3><p>Schedule a check-in or a thank-you note.</p></div>
    {/if}
    <button class="add link" onclick={onAdd}><Plus size={17} /> Add follow-up</button>
  </div>
</section>

<style>
  section { min-width: 0; overflow-wrap: anywhere; }
  .heading, .actions, .item, .add { display: flex; align-items: center; }
  .heading { justify-content: space-between; margin: -7px 0 11px; }
  h2 span { color: var(--muted); font: 550 15px 'DM Sans Variable', sans-serif; vertical-align: middle; margin-left: 4px; }
  .agenda { border-radius: 16px; overflow: hidden; border: 1px solid var(--border); background: var(--surface); }
  img { display: block; width: 100%; height: auto; aspect-ratio: 3.1; object-fit: cover; object-position: center 93%; }
  .next { padding: 21px 20px 17px; }
  .when { color: var(--rust); font-weight: 750; font-size: 11.5px; letter-spacing: .065em; }
  h3 { margin-block: 7px 3px; font-size: 20px; letter-spacing: -.035em; }
  p { font-size: 14px; color: var(--muted); }
  .note { margin-top: 10px; padding-left: 12px; border-left: 2px solid var(--border-2); color: var(--ink-2); white-space: pre-wrap; }
  .actions { gap: 5px 9px; flex-wrap: wrap; margin-top: 16px; }
  .btn { padding: 0 11px; font-size: 13px; border-radius: 26px; gap: 5px; }
  .link { font-size: 13px; font-weight: 650; color: var(--link); min-height: 44px; }
  .link:hover { text-decoration: underline; }
  .actions .link:last-child { margin-left: auto; }
  .item, .add { width: 100%; border-top: 1px solid var(--hairline); gap: 13px; padding: 14px 20px; }
  .item { text-align: left; color: var(--muted); font-size: 13px; }
  .item span { flex: 1; }
  .item[aria-expanded=true] :global(svg:last-child) { transform: rotate(180deg); }
  .detail { padding: 0 20px 18px; }
  strong { display: block; color: var(--ink); font-size: 14px; font-weight: 650; }
  b { font-size: 12px; font-weight: 650; }
  .item:hover, .add:hover { background: var(--surface-2); }
  .item:focus-visible, .add:focus-visible { outline-offset: -4px; }
  .add { justify-content: center; font-size: 14px; gap: 6px; }
  @media (max-width: 960px) {
    img { display: none; }
    .heading { margin-top: 0; }
    .next { padding: 16px; }
    .actions .link:last-child { margin-left: 0; }
  }
</style>

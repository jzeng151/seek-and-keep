<script lang="ts">
  import type { Channel, Notif, Timing } from '../../types'
  import type { DecoratedFollowUp } from '../../logic/followups'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'

  interface Props {
    notif: Notif
    error?: string | null
    fus: DecoratedFollowUp[]
    onTiming: (v: Timing) => void
    onToggleEmail: () => void
    onToggleText: () => void
    onSetChannel: (id: string, channel: Channel) => void
    onSetTiming: (id: string, timing: Timing) => void
    onClose: () => void
  }
  let { notif, error, fus, onTiming, onToggleEmail, onToggleText, onSetChannel, onSetTiming, onClose }: Props =
    $props()

  const times = [
    ['sameday', 'Same day'], ['1day', '1 day before'], ['2day', '2 days before'], ['3day', '3 days before'],
  ]
</script>

<Modal label="Notification settings" width={600} {onClose}>
  <DialogHeader title="Notification settings" subtitle="These preferences are saved. Email and text delivery aren’t available yet." {onClose} />
  <div class="dialog-body">
    {#if error}<div role="alert" class="alert">{error}</div>{/if}
    <div class="defaults">
      <label class="field">Remind me by default
        <select value={notif.timing} onchange={(e) => onTiming(e.currentTarget.value as Timing)}>
          {#each times as [value, text]}<option {value}>{text}</option>{/each}
        </select>
      </label>
      <button class="btn" aria-pressed={notif.email} onclick={onToggleEmail}>Email</button>
      <button class="btn" aria-pressed={notif.text} onclick={onToggleText}>Text</button>
    </div>
    {#if fus.length}
      <div>
        <h3 class="subheading">Individual follow-ups</h3>
        {#each fus as fu (fu.id)}
          <div class="item">
            <span><strong>{fu.action}</strong>{fu.company} · {fu.whenText}</span>
            <select class="control" aria-label="Channel for {fu.action}" value={fu.channel} onchange={(e) => onSetChannel(fu.id, e.currentTarget.value as Channel)}>
              <option value="email">Email</option><option value="text">Text</option>
            </select>
            <select class="control" aria-label="Reminder timing for {fu.action}" value={fu.timing} onchange={(e) => onSetTiming(fu.id, e.currentTarget.value as Timing)}>
              {#each times as [value, text]}<option {value}>{text}</option>{/each}
            </select>
          </div>
        {/each}
      </div>
    {/if}
  </div>
  <div class="dialog-actions"><button class="btn primary" onclick={onClose}>Done</button></div>
</Modal>

<style>
  .defaults, .item { display: grid; align-items: end; gap: 9px; grid-template-columns: 1fr auto auto; }
  .item { grid-template-columns: minmax(0, 1fr) 6.5rem 10rem; padding: 12px 0; border-top: 1px solid var(--border); font-size: .875rem; color: var(--muted); align-items: center; }
  strong { display: block; color: var(--ink); font-size: 14px; }
  button[aria-pressed=true] { background: var(--accent); color: var(--accent-ink); }
  @media (max-width: 36rem) {
    .defaults, .item { grid-template-columns: 2fr 3fr; }
    .defaults label, .item span { grid-column: 1 / -1; }
    .control { padding: 8px 4px; }
  }
  @media (max-width: 25rem) {
    .item { grid-template-columns: minmax(0, 1fr); }
  }
</style>

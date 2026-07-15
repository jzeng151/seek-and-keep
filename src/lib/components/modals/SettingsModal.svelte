<script lang="ts">
  import type { Channel, Notif, Timing } from '../../types'
  import type { DecoratedFollowUp } from '../../logic/followups'
  import Modal from '../Modal.svelte'
  import { PRIMARY_BTN } from '../../styles'

  interface Props {
    notif: Notif
    fus: DecoratedFollowUp[]
    onTiming: (v: Timing) => void
    onToggleEmail: () => void
    onToggleText: () => void
    onSetChannel: (id: string, channel: Channel) => void
    onSetTiming: (id: string, timing: Timing) => void
    onClose: () => void
  }
  let { notif, fus, onTiming, onToggleEmail, onToggleText, onSetChannel, onSetTiming, onClose }: Props =
    $props()

  const on = 'border-color:var(--accent);background:var(--accent);color:var(--accent-ink)'
  const off = 'border-color:var(--border-2);background:var(--surface);color:var(--ink-2)'
  const sectionLabel = 'font-size:12px;font-weight:700;letter-spacing:.5px;color:var(--muted);margin-bottom:11px'
  const chanBtn = 'display:flex;align-items:center;gap:7px;height:38px;padding:0 13px;border-radius:9px;border:1px solid;font-size:12.5px;font-weight:600'
  const miniSelect = 'height:36px;padding:0 8px;border:1px solid var(--border-2);border-radius:8px;background:var(--surface);outline:none;font-size:12px;color:var(--ink-2)'
</script>

<Modal label="Notification settings" width={580} {onClose}>
  <div style="padding:20px 24px;border-bottom:1px solid var(--hairline);display:flex;align-items:center">
    <div>
      <div style="font-size:16px;font-weight:700;color:var(--ink)">Notification settings</div>
      <div style="font-size:12.5px;color:var(--faint);margin-top:1px">How and when you're reminded about follow-ups</div>
    </div>
    <button onclick={onClose} aria-label="Close" style="margin-left:auto;font-size:20px;color:var(--muted);line-height:1;width:32px;height:32px"><span aria-hidden="true">✕</span></button>
  </div>
  <div style="padding:20px 24px;overflow:auto">
    <div style={sectionLabel}>DEFAULTS</div>
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:10px;flex-wrap:wrap">
      <label for="notif-timing" style="font-size:13.5px;flex:1;min-width:140px;color:var(--ink)">Remind me by default</label>
      <select id="notif-timing" value={notif.timing} onchange={(e) => onTiming(e.currentTarget.value as Timing)} style="height:40px;padding:0 10px;border:1px solid var(--border-2);border-radius:9px;background:var(--surface);outline:none;color:var(--ink-2)">
        <option value="sameday">Same day · 9:00 AM</option>
        <option value="1day">1 day before</option>
        <option value="2day">2 days before</option>
        <option value="3day">3 days before</option>
      </select>
    </div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:22px;flex-wrap:wrap">
      <span style="font-size:13.5px;flex:1;min-width:120px;color:var(--ink)">Channels</span>
      <button onclick={onToggleEmail} aria-pressed={notif.email} style="{chanBtn};{notif.email ? on : off}"><span aria-hidden="true">✉</span> Email</button>
      <button onclick={onToggleText} aria-pressed={notif.text} style="{chanBtn};{notif.text ? on : off}"><span aria-hidden="true">💬</span> Text</button>
    </div>
    <div style={sectionLabel}>PER FOLLOW-UP</div>
    <div style="display:flex;flex-direction:column;gap:9px">
      {#each fus as fu (fu.id)}
        <div style="display:flex;align-items:center;gap:11px;padding:11px 13px;border:1px solid var(--border);border-radius:10px;flex-wrap:wrap">
          <span aria-hidden="true" style="width:30px;height:30px;border-radius:8px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">{fu.channelIcon}</span>
          <span style="flex:1;min-width:120px"><span style="display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink)">{fu.action}</span><span style="display:block;font-size:11.5px;color:var(--faint)">{fu.company} · {fu.whenText}</span></span>
          <select value={fu.channel} onchange={(e) => onSetChannel(fu.id, e.currentTarget.value as Channel)} aria-label="Channel for {fu.action}" style={miniSelect}>
            <option value="email">✉ Email</option>
            <option value="text">💬 Text</option>
          </select>
          <select value={fu.timing} onchange={(e) => onSetTiming(fu.id, e.currentTarget.value as Timing)} aria-label="Reminder timing for {fu.action}" style={miniSelect}>
            <option value="sameday">Same day</option>
            <option value="1day">1 day before</option>
            <option value="2day">2 days before</option>
            <option value="3day">3 days before</option>
          </select>
        </div>
      {/each}
    </div>
  </div>
  <div style="padding:14px 24px;border-top:1px solid var(--hairline);display:flex;justify-content:flex-end;background:var(--surface-2)">
    <button onclick={onClose} style="height:40px;padding:0 18px;border-radius:9px;font-size:13px;font-weight:700;{PRIMARY_BTN}">Done</button>
  </div>
</Modal>

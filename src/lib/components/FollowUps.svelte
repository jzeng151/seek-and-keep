<script lang="ts">
  import type { DecoratedFollowUp } from '../logic/followups'
  import { PRIMARY_BTN, GHOST_BTN } from '../styles'

  interface Props {
    hero: DecoratedFollowUp | null
    queue: DecoratedFollowUp[]
    dueCount: number
    allCaughtUp: boolean
    onDone: (id: string) => void
    onSnooze: (id: string) => void
    onOpenJob: (jobId: string) => void
    onOpenSettings: () => void
  }
  let { hero, queue, dueCount, allCaughtUp, onDone, onSnooze, onOpenJob, onOpenSettings }: Props =
    $props()
</script>

<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:10px">
  <h2 style="margin:0;font-size:15px;font-weight:700;letter-spacing:-.2px;display:flex;align-items:center;gap:8px;color:var(--ink)">
    Upcoming follow-ups
    <span style="font-size:12px;font-weight:600;color:var(--muted);background:var(--chip);padding:2px 8px;border-radius:20px">{dueCount}</span>
  </h2>
  <button onclick={onOpenSettings} style="font-size:13px;font-weight:600;color:var(--link);white-space:nowrap"
    >Notification settings ›</button
  >
</div>

{#if hero}
  <div class="hero-grid">
    <!-- hero next-up -->
    <div style="background:var(--surface);border-radius:14px;padding:22px 24px;border:1.5px solid var(--accent)">
      <div style="display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:700;letter-spacing:.6px;{hero.whenChipStyle}">
        <span aria-hidden="true" style="width:7px;height:7px;border-radius:50%;background:currentColor"></span>NEXT UP · {hero.heroWhen}
      </div>
      <div style="font-size:23px;font-weight:700;letter-spacing:-.5px;margin:10px 0 4px;color:var(--ink)">{hero.action}</div>
      <div style="font-size:14px;color:var(--muted)">{hero.detail} · <span style="font-weight:600;color:var(--ink-2)">{hero.company}</span></div>
      <div style="display:flex;gap:9px;margin-top:18px;flex-wrap:wrap">
        <button onclick={() => onDone(hero.id)} style="height:40px;padding:0 18px;border-radius:9px;font-size:13px;font-weight:700;{PRIMARY_BTN}"
          >{hero.primaryLabel}</button
        >
        <button onclick={() => onSnooze(hero.id)} style="height:40px;padding:0 15px;border-radius:9px;font-size:13px;font-weight:600;{GHOST_BTN}"
          >Snooze</button
        >
        <button onclick={() => onOpenJob(hero.jobId)} style="height:40px;padding:0 15px;border-radius:9px;font-size:13px;font-weight:600;{GHOST_BTN}"
          >View job</button
        >
      </div>
    </div>

    <!-- queue -->
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:8px 10px;display:flex;flex-direction:column">
      {#each queue as fu (fu.id)}
        <button
          class="queue-item"
          onclick={() => onOpenJob(fu.jobId)}
          aria-label={fu.aria}
          style="display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:9px;text-align:left;width:100%"
        >
          <span aria-hidden="true" style="width:30px;height:30px;border-radius:8px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">{fu.channelIcon}</span>
          <span style="flex:1;min-width:0">
            <span style="display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink)">{fu.action}</span>
            <span style="display:block;font-size:12px;color:var(--faint)">{fu.company}</span>
          </span>
          <span style="font-size:12px;font-weight:700;white-space:nowrap;{fu.whenChipStyle}">{fu.whenShort}</span>
        </button>
      {/each}
      {#if queue.length === 0}
        <div style="padding:20px;text-align:center;font-size:13px;color:var(--faint)">Nothing else queued</div>
      {/if}
    </div>
  </div>
{/if}

{#if allCaughtUp}
  <div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:28px;text-align:center;margin-bottom:30px;color:var(--muted);font-size:14px">
    ✓ All caught up — no follow-ups due.
  </div>
{/if}

<style>
  .hero-grid {
    display: grid;
    gap: 14px;
    margin-bottom: 30px;
    grid-template-columns: 1.35fr 1fr;
  }
  @media (max-width: 859px) {
    .hero-grid {
      grid-template-columns: 1fr;
    }
  }
  .queue-item:hover {
    background: var(--surface-2);
  }
</style>

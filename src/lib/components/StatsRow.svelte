<script lang="ts">
  import type { Stats } from '../logic/stats'
  let { stats }: { stats: Stats } = $props()
  const entries = $derived([
    ['Applications sent', stats.sent], ['Saved for later', stats.saved],
    ['Interviewing', stats.interviewing], ['Offers', stats.offers],
    ['Follow-ups scheduled', stats.due], ['Rejected / ghosted', stats.closed],
    ['Applied', stats.applied], ['Total applications', stats.total],
  ])
</script>

<div class="grid" role="list" aria-label="Application summary">
  {#each entries as [label, value]}
    <div role="listitem"><strong>{value}</strong><span>{label}</span></div>
  {/each}
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    padding: 18px 4px;
    gap: 18px 0;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 18px;
    margin-bottom: 28px;
  }
  .grid > div { padding: 0 9px 0 clamp(12px, 1.45vw, 25px); border-left: 1px solid var(--hairline); }
  .grid > div:first-child { border: none; }
  strong { display: block; font: 500 1.875rem/1.1 var(--serif); font-variant-numeric: tabular-nums; }
  .grid > div:first-child strong { color: var(--rust); }
  span { display: block; font-size: .875rem; color: var(--muted); margin-top: 4px; overflow-wrap: anywhere; }
  @media (max-width: 1250px) {
    .grid { grid-template-columns: repeat(4, 1fr); padding: 18px 0; margin-bottom: 24px; }
    .grid > div:nth-child(5) { border: none; }
    .grid > div { padding-left: 20px; }
  }
  @media (max-width: 759px) {
    .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; padding: 14px 16px; margin-bottom: 16px; }
    .grid > div { display: flex; gap: 8px; align-items: center; padding: 0; border: none; }
    strong { font-size: 1.375rem; padding-top: 3px; }
    span { font-size: .8125rem; margin: 0; line-height: 1.35; }
  }
</style>

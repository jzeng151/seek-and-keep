<script lang="ts">
  import type { Stats } from '../logic/stats'

  interface Props {
    stats: Stats
  }
  let { stats }: Props = $props()

  const tileStyle =
    'background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:15px 17px'
  const numStyle = 'font-size:29px;font-weight:700;line-height:1;letter-spacing:-1px'
  const labelStyle = 'margin-top:6px;font-size:12.5px;color:var(--faint)'
</script>

<h2 class="sr-only">Application summary</h2>
<div class="grid" role="list">
  <div role="listitem" style={tileStyle}>
    <div style="{numStyle};color:var(--ink)">{stats.total}</div>
    <div style={labelStyle}>Total applications</div>
  </div>
  <div role="listitem" style={tileStyle}>
    <div style="{numStyle};color:var(--c-amber)">{stats.applied}</div>
    <div style={labelStyle}>Applied</div>
  </div>
  <div role="listitem" style={tileStyle}>
    <div style="{numStyle};color:var(--c-violet)">{stats.interviewing}</div>
    <div style={labelStyle}>Interviewing</div>
  </div>
  <div role="listitem" style={tileStyle}>
    <div style="{numStyle};color:var(--c-green)">{stats.offers}</div>
    <div style={labelStyle}>Offers</div>
  </div>
  <div
    role="listitem"
    style="background:var(--surface);border-radius:12px;padding:15px 17px;border:1.5px solid var(--accent)"
  >
    <div style="{numStyle};color:var(--accent)">{stats.due}</div>
    <div style="margin-top:6px;font-size:12.5px;color:var(--accent)">Follow-ups due</div>
  </div>
  <div role="listitem" style={tileStyle}>
    <div style="{numStyle};color:var(--c-red)">{stats.closed}</div>
    <div style={labelStyle}>Rejected / ghosted</div>
  </div>
</div>

<style>
  .grid {
    display: grid;
    gap: 12px;
    margin-bottom: 26px;
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
  @media (max-width: 999px) {
    .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 759px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>

<script lang="ts">
  import type { Tab } from '../logic/stats'
  import { PRIMARY_BTN } from '../styles'

  interface Props {
    tabs: Tab[]
    filter: string
    onSelect: (value: string) => void
  }
  let { tabs, filter, onSelect }: Props = $props()

  const unselected = 'background:var(--surface);color:var(--ink-2);border:1px solid var(--border-2)'
</script>

<div role="tablist" aria-label="Filter applications by status" style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
  {#each tabs as tab (tab.value)}
    <button
      onclick={() => onSelect(tab.value)}
      role="tab"
      aria-selected={filter === tab.value}
      style="display:flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:20px;font-size:12.5px;font-weight:600;{filter ===
      tab.value
        ? PRIMARY_BTN
        : unselected}"
    >
      {tab.label} <span style="opacity:.7">{tab.count}</span>
    </button>
  {/each}
</div>

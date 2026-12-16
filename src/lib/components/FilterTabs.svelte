<script lang="ts">
  import { tick } from 'svelte'
  import type { Tab } from '../logic/stats'

  interface Props {
    tabs: Tab[]
    filter: string
    onSelect: (value: string) => void
  }
  let { tabs, filter, onSelect }: Props = $props()
  const visible = $derived(tabs.filter((tab) => tab.count || tab.value === filter || tab.value === 'all'))

  async function navigate(event: KeyboardEvent, index: number) {
    const keys: Record<string, number> = {
      ArrowLeft: (index + visible.length - 1) % visible.length,
      ArrowRight: (index + 1) % visible.length,
      Home: 0,
      End: visible.length - 1,
    }
    const next = keys[event.key]
    if (next === undefined) return
    event.preventDefault()
    const tablist = (event.currentTarget as HTMLElement).parentElement!
    const tab = tablist.querySelectorAll('button')[next]
    tab.focus({ preventScroll: true })
    onSelect(visible[next].value)
    // Leaving an empty filter can remove it and shift the remaining tabs.
    await tick()
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
</script>

<div role="tablist" aria-label="Filter applications by status">
  {#each visible as tab, index (tab.value)}
    <button role="tab" aria-selected={filter === tab.value} tabindex={filter === tab.value ? 0 : -1}
      aria-controls="results" onclick={() => onSelect(tab.value)} onkeydown={(e) => navigate(e, index)}>
      {tab.label} <span>{tab.count}</span>
    </button>
  {/each}
</div>

<style>
  div { display: flex; overflow-x: auto; scrollbar-width: thin; gap: 18px; border-bottom: 1px solid var(--border); }
  button { display: flex; align-items: center; gap: 6px; min-height: 48px; flex: none; font-size: .875rem; font-weight: 550; color: var(--muted); border-bottom: 2px solid transparent; }
  button:focus-visible { outline-offset: -3px; }
  button:hover { color: var(--ink); }
  span { padding: 1px 6px; border-radius: 8px; font-size: .75rem; font-variant-numeric: tabular-nums; background: var(--chip); }
  button[aria-selected=true] { color: var(--ink); border-bottom-color: var(--rust); }
  button[aria-selected=true] span { color: var(--accent-ink); background: var(--accent); }
</style>

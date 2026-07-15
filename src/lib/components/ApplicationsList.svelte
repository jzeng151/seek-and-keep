<script lang="ts">
  import type { DecoratedJob } from '../logic/jobs'
  import type { Tab } from '../logic/stats'
  import FilterTabs from './FilterTabs.svelte'
  import JobRow from './JobRow.svelte'

  interface Props {
    jobs: DecoratedJob[]
    tabs: Tab[]
    filter: string
    noResults: boolean
    onSelectFilter: (value: string) => void
    onViewJD: (id: string) => void
    onAttach: (id: string) => void
    onToggleEmail: (id: string) => void
    onToggleText: (id: string) => void
  }
  let { jobs, tabs, filter, noResults, onSelectFilter, onViewJD, onAttach, onToggleEmail, onToggleText }: Props =
    $props()
</script>

<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:14px;flex-wrap:wrap">
  <h2 style="margin:0;font-size:15px;font-weight:700;letter-spacing:-.2px;color:var(--ink)">Applications</h2>
  <FilterTabs {tabs} {filter} onSelect={onSelectFilter} />
</div>

<div role="list" style="display:flex;flex-direction:column;gap:10px">
  {#each jobs as job (job.id)}
    <JobRow
      {job}
      onViewJD={() => onViewJD(job.id)}
      onAttach={() => onAttach(job.id)}
      onToggleEmail={() => onToggleEmail(job.id)}
      onToggleText={() => onToggleText(job.id)}
    />
  {/each}
  {#if noResults}
    <div style="background:var(--surface);border:1px dashed var(--border-2);border-radius:13px;padding:34px;text-align:center;color:var(--muted);font-size:14px">
      No applications match your search.
    </div>
  {/if}
</div>

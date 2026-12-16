<script lang="ts">
  import type { Status } from '../types'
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
    onStatus: (id: string, status: Status) => void
    onReset?: () => void
    onViewJD: (id: string) => void
    onTailor: (id: string) => void
    onAttach: (id: string) => void
    onToggleEmail: (id: string) => void
    onToggleText: (id: string) => void
  }
  let { jobs, tabs, filter, noResults, onSelectFilter, onStatus, onReset, onViewJD, onTailor, onAttach, onToggleEmail, onToggleText }: Props =
    $props()
</script>

<section aria-labelledby="application-list">
  <h2 id="application-list">Applications</h2>
  <FilterTabs {tabs} {filter} onSelect={onSelectFilter} />
  <div role="tabpanel" id="results" aria-label="{filter} applications">
    {#if noResults}
      <div class="empty" role="status">
        <p>No applications match your search.</p>
        <button class="btn" onclick={onReset}>Clear filters</button>
      </div>
    {:else}
      <div role="list">
        {#each jobs as job (job.id)}
          <JobRow {job} onStatus={(status) => onStatus(job.id, status)}
            onTailor={() => onTailor(job.id)}
            onViewJD={() => onViewJD(job.id)} onAttach={() => onAttach(job.id)}
            onToggleEmail={() => onToggleEmail(job.id)} onToggleText={() => onToggleText(job.id)} />
        {/each}
      </div>
    {/if}
  </div>
</section>

<style>
  section { min-width: 0; }
  .empty { padding: 44px 16px; text-align: center; color: var(--muted); }
  .empty p { margin-bottom: 14px; }
</style>

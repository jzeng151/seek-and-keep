<script lang="ts">
  import { onMount } from 'svelte'
  import { dashboard } from './lib/stores/dashboard.svelte'
  import { themeVars } from './lib/logic/theme'
  import { formatLongDate } from './lib/logic/dates'
  import { STATUSES } from './lib/types'
  import TopBar from './lib/components/TopBar.svelte'
  import StatsRow from './lib/components/StatsRow.svelte'
  import FollowUps from './lib/components/FollowUps.svelte'
  import ApplicationsList from './lib/components/ApplicationsList.svelte'
  import JdModal from './lib/components/modals/JdModal.svelte'
  import AttachModal from './lib/components/modals/AttachModal.svelte'
  import TemplatesModal from './lib/components/modals/TemplatesModal.svelte'
  import AddJobModal from './lib/components/modals/AddJobModal.svelte'
  import SettingsModal from './lib/components/modals/SettingsModal.svelte'

  const d = dashboard

  onMount(() => d.load())

  const resumes = $derived(d.templates.filter((t) => t.type === 'resume'))
  const covers = $derived(d.templates.filter((t) => t.type === 'cover'))
  const resumeRows = $derived(resumes.map((t) => ({ ...t, uses: d.templateUses(t.id) })))
  const coverRows = $derived(covers.map((t) => ({ ...t, uses: d.templateUses(t.id) })))
</script>

<div style="min-height:100vh;background:var(--bg);color:var(--ink);{themeVars(d.theme)}">
  <TopBar
    query={d.query}
    templateCount={d.templates.length}
    dark={d.dark}
    onQuery={(v) => d.setQuery(v)}
    onOpenTemplates={() => d.openModal('templates')}
    onOpenAddJob={() => d.openModal('addjob')}
    onToggleDark={() => d.toggleDark()}
  />

  <main class="main">
    <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:20px">
      <div>
        <h1 style="margin:0;font-size:26px;font-weight:700;letter-spacing:-.7px;color:var(--ink)">Dashboard</h1>
        <div style="margin-top:3px;font-size:13.5px;color:var(--faint)">{formatLongDate(d.now)}</div>
      </div>
    </div>

    {#if d.error}
      <div style="background:#F8E1E1;color:#A5271C;border:1px solid #E9BcBc;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13.5px">
        Couldn’t reach the database: {d.error}. Is Supabase running (<code>npm run db:start</code>)?
      </div>
    {/if}

    <StatsRow stats={d.stats} />

    <FollowUps
      hero={d.hero}
      queue={d.queue}
      dueCount={d.stats.due}
      allCaughtUp={d.allCaughtUp}
      onDone={(id) => d.doneFollowUp(id)}
      onSnooze={(id) => d.snoozeFollowUp(id)}
      onOpenJob={(jobId) => d.openModal('jd', jobId)}
      onOpenSettings={() => d.openModal('settings')}
    />

    <ApplicationsList
      jobs={d.decoratedJobs}
      tabs={d.tabs}
      filter={d.filter}
      noResults={d.noResults}
      onSelectFilter={(v) => d.setFilter(v)}
      onViewJD={(id) => d.openModal('jd', id)}
      onAttach={(id) => d.openModal('attach', id)}
      onToggleEmail={(id) => d.toggleNotify(id, 'email')}
      onToggleText={(id) => d.toggleNotify(id, 'text')}
    />
  </main>

  {#if d.modal.type === 'jd' && d.decoratedModalJob}
    <JdModal
      job={d.decoratedModalJob}
      onClose={() => d.closeModal()}
      onAttach={() => d.openModal('attach', d.modal.jobId)}
    />
  {/if}

  {#if d.modal.type === 'attach' && d.modalJob}
    <AttachModal
      company={d.modalJob.company}
      role={d.modalJob.role}
      {resumes}
      {covers}
      resumeId={d.modalJob.resumeId}
      coverId={d.modalJob.coverId}
      onPick={(kind, tplId) => d.modalJob && d.setDoc(d.modalJob.id, kind, tplId)}
      onOpenTemplates={() => d.openModal('templates')}
      onClose={() => d.closeModal()}
    />
  {/if}

  {#if d.modal.type === 'templates'}
    <TemplatesModal
      resumes={resumeRows}
      covers={coverRows}
      draft={d.draftTpl}
      onName={(v) => (d.draftTpl.name = v)}
      onType={(v) => (d.draftTpl.type = v)}
      onRole={(v) => (d.draftTpl.role = v)}
      onAdd={() => d.addTemplate()}
      onRemove={(id) => d.removeTemplate(id)}
      onClose={() => d.closeModal()}
    />
  {/if}

  {#if d.modal.type === 'addjob'}
    <AddJobModal
      draft={d.draftJob}
      statuses={STATUSES}
      onField={(field, value) => ((d.draftJob[field] as string) = value)}
      onAdd={() => d.addJob()}
      onClose={() => d.closeModal()}
    />
  {/if}

  {#if d.modal.type === 'settings'}
    <SettingsModal
      notif={d.notif}
      fus={d.decoratedFollowUps}
      onTiming={(v) => d.setNotif('timing', v)}
      onToggleEmail={() => d.setNotif('email', !d.notif.email)}
      onToggleText={() => d.setNotif('text', !d.notif.text)}
      onSetChannel={(id, ch) => d.setFollowUpChannel(id, ch)}
      onSetTiming={(id, t) => d.setFollowUpTiming(id, t)}
      onClose={() => d.closeModal()}
    />
  {/if}
</div>

<style>
  .main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 26px 28px 60px;
  }
  @media (max-width: 679px) {
    .main {
      padding: 18px 16px 44px;
    }
  }
</style>

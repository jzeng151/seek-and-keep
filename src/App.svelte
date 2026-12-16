<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { dashboard } from './lib/stores/dashboard.svelte'
  import { ExperienceStore } from './lib/stores/experience.svelte'
  import { auth } from './lib/stores/auth.svelte'
  import { themeVars } from './lib/logic/theme'
  import { getNow, formatLongDate } from './lib/logic/dates'
  import { STATUSES } from './lib/types'
  import LandingPage from './lib/components/LandingPage.svelte'
  import TopBar from './lib/components/TopBar.svelte'
  import StatsRow from './lib/components/StatsRow.svelte'
  import FollowUps from './lib/components/FollowUps.svelte'
  import ApplicationsList from './lib/components/ApplicationsList.svelte'
  import JdModal from './lib/components/modals/JdModal.svelte'
  import AttachModal from './lib/components/modals/AttachModal.svelte'
  import DocumentsModal from './lib/components/modals/DocumentsModal.svelte'
  import DocumentViewerModal from './lib/components/modals/DocumentViewerModal.svelte'
  import AddJobModal from './lib/components/modals/AddJobModal.svelte'
  import FollowUpModal from './lib/components/modals/FollowUpModal.svelte'
  import SettingsModal from './lib/components/modals/SettingsModal.svelte'
  import ExperienceModal from './lib/components/experience/ExperienceModal.svelte'
  import TailorModal from './lib/components/experience/TailorModal.svelte'
  import Library from '@lucide/svelte/icons/library'

  const d = dashboard
  let showFollowUps = $state(false)

  onMount(() => {
    auth.init()
    const timer = window.setInterval(() => { d.now = getNow() }, 60_000)
    return () => clearInterval(timer)
  })

  const userId = $derived(auth.user?.id)
  $effect(() => {
    const id = userId
    untrack(() => {
      d.reset()
      showFollowUps = false
      if (id) d.load()
    })
    if (id) window.scrollTo({ top: 0, behavior: 'instant' })
  })

  const resumes = $derived(d.documents.filter((t) => t.type === 'resume'))
  const covers = $derived(d.documents.filter((t) => t.type === 'cover'))
  const resumeRows = $derived(resumes.map((t) => ({ ...t, uses: d.documentUses(t.id) })))
  const coverRows = $derived(covers.map((t) => ({ ...t, uses: d.documentUses(t.id) })))
</script>

<svelte:head>
  <title>{auth.session ? 'Dashboard · Seek and Keep' : 'Seek and Keep · Job application tracker'}</title>
</svelte:head>

{#if !auth.ready}
  <div class="loading intro-loading" role="status">Loading…</div>
{:else if !auth.session}
  <LandingPage {auth} />
{:else}
<div class="workspace" style={themeVars(d.theme)}>
  <TopBar
    query={d.query}
    documentCount={d.documents.length}
    dark={d.dark}
    userEmail={auth.user?.email ?? ''}
    onQuery={(v) => { showFollowUps = false; d.setQuery(v) }}
    onOpenDocuments={() => d.openModal('documents')}
    onOpenAddJob={() => d.openModal('addjob')}
    onToggleDark={() => d.toggleDark()}
    onSignOut={() => auth.signOut()}
  />

  <main>
    <div class="heading">
      <h1>Dashboard</h1>
      <div class="heading-actions">
        <span>{formatLongDate(d.now)}</span>
        <button class="btn" onclick={() => d.openModal('experience')}><Library size={18} /> Experience library</button>
      </div>
    </div>
    {#if d.error && !d.modal.type}
      <div class="alert" role="alert">
        {d.error}
        <button class="btn" onclick={() => d.load()}>Retry</button>
      </div>
    {/if}
    {#if d.loading}
      <div role="status" class="loading">Loading applications…</div>
    {:else if !d.jobs.length && !d.error}
      <div class="welcome">
        <h2>Your first application</h2>
        <p>Add a job you’ve applied for, or save one you’re still considering. A company name is enough to get started.</p>
        <button class="btn primary" onclick={() => d.openModal('addjob')}>Add your first job</button>
      </div>
    {:else if d.jobs.length}
      <StatsRow stats={d.stats} />
      <div class="switcher" role="group" aria-label="Dashboard view">
        <button aria-pressed={!showFollowUps} aria-label="Show applications" onclick={() => showFollowUps = false}>Applications</button>
        <button aria-pressed={showFollowUps} aria-label="Show follow-ups" onclick={() => showFollowUps = true}>Follow-ups ({d.stats.due})</button>
      </div>
      <div class="panels" class:showFollowUps>
        <ApplicationsList
          jobs={d.decoratedJobs}
          tabs={d.tabs}
          filter={d.filter}
          noResults={d.noResults}
          onReset={() => { d.setQuery(''); d.setFilter('all') }}
          onStatus={(id, status) => d.setStatus(id, status)}
          onSelectFilter={(v) => d.setFilter(v)}
          onViewJD={(id) => d.openModal('jd', id)}
          onTailor={(id) => d.openModal('experience', id)}
          onAttach={(id) => d.openModal('attach', id)}
          onToggleEmail={(id) => d.toggleNotify(id, 'email')}
          onToggleText={(id) => d.toggleNotify(id, 'text')}
        />
        <FollowUps
          hero={d.hero}
          queue={d.queue}
          dueCount={d.stats.due}
          allCaughtUp={d.allCaughtUp}
          onAdd={() => d.openModal('followup')}
          onSaveNote={(id, detail) => d.updateFollowUpNote(id, detail)}
          onDone={(id) => d.doneFollowUp(id)}
          onSnooze={(id) => d.snoozeFollowUp(id)}
          onOpenJob={(jobId) => d.openModal('jd', jobId)}
          onOpenSettings={() => d.openModal('settings')}
        />
      </div>
    {/if}
  </main>

  {#if d.modal.type === 'experience' && userId}
    {#key `${userId}:${d.modal.jobId}`}
      {@const store = new ExperienceStore(userId)}
      {#if d.modalJob}
        <TailorModal {store} job={d.modalJob} onClose={() => d.closeModal()} />
      {:else}
        <ExperienceModal {store} onClose={() => d.closeModal()} />
      {/if}
    {/key}
  {/if}

  {#if d.modal.type === 'followup'}
    <FollowUpModal jobs={d.jobs} defaults={d.notif} now={d.now} saving={d.saving} error={d.error}
      onAdd={(draft) => d.addFollowUp(draft)} onClose={() => d.closeModal()} />
  {/if}

  {#if d.modal.type === 'jd' && d.decoratedModalJob}
    <JdModal
      job={d.decoratedModalJob}
      error={d.error} saving={d.saving}
      onClose={() => d.closeModal()}
      onAttach={() => d.openModal('attach', d.modal.jobId)}
      onTailor={() => d.openModal('experience', d.modal.jobId)}
      onView={(path, name) => d.openDocument(path, name)}
      onSaveJd={async (text) => d.modal.jobId ? d.updateJd(d.modal.jobId, text) : false}
    />
  {/if}

  {#if d.modal.type === 'attach' && d.modalJob}
    <AttachModal
      error={d.error}
      company={d.modalJob.company}
      role={d.modalJob.role}
      {resumes}
      {covers}
      resumeId={d.modalJob.resumeId}
      coverId={d.modalJob.coverId}
      onPick={(kind, docId) => d.modalJob && d.setDoc(d.modalJob.id, kind, docId)}
      onOpenDocuments={() => d.openModal('documents')}
      onClose={() => d.closeModal()}
    />
  {/if}

  {#if d.modal.type === 'documents'}
    <DocumentsModal
      resumes={resumeRows}
      covers={coverRows}
      error={d.error} saving={d.saving}
      draft={d.draftDoc}
      onName={(v) => (d.draftDoc.name = v)}
      onType={(v) => (d.draftDoc.type = v)}
      onRole={(v) => (d.draftDoc.role = v)}
      onFile={(file) => (d.draftDocFile = file)}
      onAdd={() => d.addDocument()}
      onRemove={(id) => d.removeDocument(id)}
      onView={(path, name) => d.openDocument(path, name)}
      onClose={() => d.closeModal()}
    />
  {/if}

  {#if d.viewerUrl}
    <DocumentViewerModal url={d.viewerUrl} name={d.viewerName} onClose={() => d.closeViewer()} />
  {/if}

  {#if d.modal.type === 'addjob'}
    <AddJobModal
      error={d.error} saving={d.saving}
      draft={d.draftJob}
      statuses={STATUSES}
      onField={(field, value) => ((d.draftJob[field] as string) = value)}
      onAdd={() => { showFollowUps = false; d.addJob() }}
      onClose={() => d.closeModal()}
    />
  {/if}

  {#if d.modal.type === 'settings'}
    <SettingsModal
      error={d.error}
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
{/if}

<style>
  .workspace {
    min-height: 100vh;
    background: var(--bg);
    color: var(--ink);
    /* The toolbar and main share a 72rem working area, plus the same gutters. */
    --space: max(16px, 4vw, 30vw - 18rem);
    --content: calc(72rem + 2 * var(--space));
  }
  .loading { min-height: 45vh; display: grid; place-items: center; color: var(--muted); }
  .intro-loading { min-height: 100dvh; color: #ede6d9; background: #142338; }
  main { max-width: var(--content); margin-inline: auto; padding: 28px var(--space) 80px; }
  .heading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 24px; margin-bottom: 18px; overflow-wrap: anywhere; }
  h1 { font: 475 2.5rem/1.12 var(--serif); letter-spacing: -.013em; }
  .heading span { color: var(--muted); font-size: .9375rem; }
  .heading-actions { display: flex; align-items: center; gap: 8px 20px; flex-wrap: wrap; }
  .alert { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 12px 0; }
  .welcome { text-align: center; padding: clamp(24px, 4vw, 56px) 20px; border: 1px solid var(--border); border-radius: 18px; background: var(--surface); }
  .welcome p { color: var(--muted); margin: 12px auto 22px; max-width: 42ch; }
  main :global(h2) { font: var(--section-title); letter-spacing: -.013em; }
  .switcher { display: none; }
  .panels { display: grid; grid-template-columns: minmax(0, 1fr) minmax(350px, 31%); gap: clamp(30px, 3vw, 44px); align-items: start; }
  @media (max-width: 960px) {
    .panels { grid-template-columns: minmax(0,1fr); }
    .switcher { display: flex; padding: 4px; background: var(--chip); border-radius: 13px; margin-bottom: 16px; }
    .switcher button { min-height: 44px; font-size: 14px; font-weight: 650; flex: 1; color: var(--muted); border-radius: 10px; }
    .switcher [aria-pressed=true] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 4px #10373c14; }
    .panels.showFollowUps > :global(section:first-child), .panels:not(.showFollowUps) > :global(section:last-child) { display: none; }
    .panels:not(.showFollowUps) :global(#application-list) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @media (max-width: 680px) {
    main { padding-top: 16px; --section-title: 500 1.5625rem/1.2 var(--serif); }
    .heading { flex-direction: column; margin-bottom: 14px; }
    h1 { font-size: 2rem; }
    .heading span { font-size: .8125rem; }
  }
</style>

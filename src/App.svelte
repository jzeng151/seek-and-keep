<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { dashboard } from './lib/stores/dashboard.svelte'
  import { auth } from './lib/stores/auth.svelte'
  import { themeVars } from './lib/logic/theme'
  import { getNow, formatLongDate } from './lib/logic/dates'
  import { STATUSES } from './lib/types'
  import LoginPage from './lib/components/LoginPage.svelte'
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

{#if !auth.ready}
  <div class="loading intro-loading" role="status">Loading…</div>
{:else if !auth.session}
  <LoginPage
    error={auth.error}
    onGoogle={() => auth.signInWithGoogle()}
    onSignIn={(email, password) => auth.signInWithPassword(email, password)}
    onSignUp={(email, password) => auth.signUpWithPassword(email, password)}
  />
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
      <span>{formatLongDate(d.now)}</span>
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
        <img src="/art/tour/room.webp" alt="" width="960" height="768" />
        <div>
          <h2>Your first application</h2>
          <p>Add a job you’ve applied for, or save one you’re still considering. A company name is enough to get started.</p>
          <button class="btn primary" onclick={() => d.openModal('addjob')}>Add your first job</button>
        </div>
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
  .workspace { min-height: 100vh; background: var(--bg); color: var(--ink); --content: 1344px; --space: clamp(18px, 4vw, 52px); }
  .loading { min-height: 45vh; display: grid; place-items: center; color: var(--muted); }
  .intro-loading { min-height: 100dvh; color: #fff7e9; background: #061025; }
  main { max-width: var(--content); margin-inline: auto; padding: 36px var(--space) 80px; }
  .heading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 6px 24px; margin-bottom: 22px; }
  h1 { font: 530 46px/1 var(--serif); letter-spacing: -.05em; }
  .heading span { color: var(--muted); font-size: 15px; }
  .alert { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 12px 0; }
  .welcome { display: grid; grid-template-columns: 1fr 1fr; align-items: center; border: 1px solid var(--border); border-radius: 18px; overflow: hidden; background: var(--surface); }
  .welcome img { width: 100%; height: 100%; object-fit: cover; object-position: center 68%; }
  .welcome div { padding: clamp(24px, 4vw, 62px); }
  .welcome p { color: var(--muted); margin: 12px 0 22px; max-width: 42ch; }
  main :global(h2) { font: 550 30px/1.15 var(--serif); letter-spacing: -.04em; }
  .switcher { display: none; }
  .panels { display: grid; grid-template-columns: minmax(0, 1fr) minmax(350px, 31%); gap: clamp(30px, 4vw, 60px); align-items: start; }
  @media (max-width: 960px) {
    .panels { grid-template-columns: minmax(0,1fr); }
    .switcher { display: flex; padding: 4px; background: var(--chip); border-radius: 13px; margin-bottom: 16px; }
    .switcher button { min-height: 44px; font-size: 14px; font-weight: 650; flex: 1; color: var(--muted); border-radius: 10px; }
    .switcher [aria-pressed=true] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 4px #10373c14; }
    .panels.showFollowUps > :global(section:first-child), .panels:not(.showFollowUps) > :global(section:last-child) { display: none; }
    .panels:not(.showFollowUps) :global(#application-list) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @media (max-width: 680px) {
    main { padding-top: 24px; }
    .heading { margin-bottom: 18px; }
    h1 { font-size: 37px; }
    .heading span { font-size: 13px; }
    .welcome { grid-template-columns: 1fr; }
    .welcome img { aspect-ratio: 2; height: auto; }
    main :global(h2) { font-size: 26px; }
  }
</style>

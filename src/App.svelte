<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { dashboard } from './lib/stores/dashboard.svelte'
  import { auth } from './lib/stores/auth.svelte'
  import { themeVars } from './lib/logic/theme'
  import { formatLongDate } from './lib/logic/dates'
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
  import SettingsModal from './lib/components/modals/SettingsModal.svelte'

  const d = dashboard

  onMount(() => auth.init())

  const userId = $derived(auth.user?.id)
  $effect(() => {
    const id = userId
    untrack(() => {
      d.reset()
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
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--faint);font-size:14px">Loading…</div>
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
    onQuery={(v) => d.setQuery(v)}
    onOpenDocuments={() => d.openModal('documents')}
    onOpenAddJob={() => d.openModal('addjob')}
    onToggleDark={() => d.toggleDark()}
    onSignOut={() => auth.signOut()}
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
      onReset={() => { d.setQuery(''); d.setFilter('all') }}
      onStatus={(id, status) => d.setStatus(id, status)}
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
      onAdd={() => d.addJob()}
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

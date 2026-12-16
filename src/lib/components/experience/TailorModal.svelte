<script lang="ts">
  import { onMount } from 'svelte'
  import type { Job } from '../../types'
  import { matchReasons, sameSelection, type Bullet, type Experience } from '../../logic/experience'
  import { bulletContent, sectionContent, copyExperience, type CopyContent } from '../../logic/copyExperience'
  import type { ExperienceStore } from '../../stores/experience.svelte'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'
  import ExperienceModal from './ExperienceModal.svelte'

  let { store, job, onClose }: { store: ExperienceStore; job: Job; onClose: () => void } = $props()
  const library = $derived(store.library)
  const versions = $derived(store.versions)
  const draft = $derived(store.draft)
  let revision = $state(0)
  let managing = $state(false)
  const saving = $derived(store.saving)
  const error = $derived(store.selectionError)
  let notice = $state('')
  let fallback = $state('')
  let plain = $state(false)
  let showSelection = $state(false)
  const saved = $derived(versions.find(v => v.revision === revision))
  const sections = $derived(saved?.sections ?? draft)
  const selected = $derived(new Set(sections.flatMap(e => e.bullets.map(b => b.id))))
  const complete = (entry: Experience) => entry.bullets.every(b => b.text.trim())
  const valid = $derived(sections.every(complete))
  const dirty = $derived(!sameSelection(draft, versions[0]?.sections ?? []))
  const matches = $derived(library.flatMap(entry => entry.bullets.map(bullet => ({
    entry, bullet, reasons: matchReasons(bullet, job.jd),
  }))).filter(item => item.reasons.length))
  const remaining = $derived(matches.filter(m => !selected.has(m.bullet.id)))

  onMount(() => {
    void store.loadLibrary()
    void store.loadHistory(job.id)
  })

  function changed() {
    notice = ''
    fallback = ''
  }
  function include(entry: Experience, bullet: Bullet) {
    changed()
    const group = draft.find(e => e.id === entry.id)
    if (group) {
      group.title = entry.title
      group.details = entry.details
      group.bullets.push({ ...bullet })
    } else draft.push({ id: entry.id, title: entry.title, details: entry.details, bullets: [{ ...bullet }] })
  }
  function remove(id: string) {
    changed()
    store.draft = draft.map(e => ({ ...e, bullets: e.bullets.filter(b => b.id !== id) })).filter(e => e.bullets.length)
  }
  function move<T>(items: T[], i: number) {
    changed()
    const previous = items[i - 1]
    items[i - 1] = items[i]
    items[i] = previous
  }
  async function copy(content: CopyContent) {
    changed()
    try { notice = await copyExperience(content, !plain) }
    catch { fallback = content.text }
  }
  async function save(submitted: boolean) {
    if (saving || saved || !valid || (submitted && !draft.length)) return
    changed()
    if (await store.saveSelection(job.id, submitted)) {
      notice = submitted ? 'Saved as submitted. Nothing was sent.' : 'Draft saved.'
    }
  }
  function close() {
    if (!saving && (!dirty || window.confirm('Discard unsaved changes to this selection?'))) onClose()
  }
</script>

<Modal label="Tailor résumé" width={1060} onClose={close}>
  <DialogHeader title="Tailor résumé" subtitle={[job.company, job.role === '—' ? '' : job.role].filter(Boolean).join(' · ')} onClose={close} />
  {#if !store.historyLoaded}
    <div class="dialog-body">
      {#if error}<p role="alert" class="alert">{error}</p><button class="btn" onclick={() => store.loadHistory(job.id)}>Retry</button>
      {:else}<p role="status">Loading experience…</p>{/if}
    </div>
  {:else}
    <div class="context">
      {#if job.jd}
        <details><summary>Job description</summary><p>{job.jd}</p></details>
      {:else}<p>Save a job description to see keyword matches. You can still choose bullets below.</p>{/if}
      {#if versions.length}
        <select class="control" aria-label="Selection history" disabled={saving} bind:value={revision}
          onchange={() => { showSelection = true; changed() }}>
          <option value={0}>Current draft{dirty ? ' · unsaved' : ''}</option>
          {#each versions as v (v.revision)}
            <option value={v.revision}>{v.submitted ? 'Submitted' : 'Draft'} #{v.revision} · {new Date(v.createdAt).toLocaleString()}</option>
          {/each}
        </select>
      {/if}
    </div>
    {#if !saved}
      <div class="switch" role="group" aria-label="Tailoring view">
        <button aria-pressed={!showSelection} onclick={() => showSelection = false}>Library</button>
        <button aria-pressed={showSelection} onclick={() => showSelection = true}>Selected ({selected.size})</button>
      </div>
    {/if}
    <fieldset disabled={saving} class:history={!!saved} class:showSelection>
      {#if !saved}
        <section class="library" aria-label="Available bullets">
          <div class="row"><h3>Experience library</h3>
            {#if store.libraryLoaded}<button class="link" onclick={() => managing = true}>Manage library</button>{/if}
          </div>
          {#if !store.libraryLoaded && store.libraryError}
            <p class="alert" role="alert">{store.libraryError}</p>
            <button class="btn" onclick={() => store.loadLibrary()}>Retry library</button>
          {:else if !store.libraryLoaded}
            <p role="status">Loading library…</p>
          {:else if !library.length}
            <p>Add a job, project or volunteer role to start choosing bullets.</p>
            <button class="btn primary" onclick={() => managing = true}>Add experience</button>
          {:else if job.jd}
            <div class="match row">
              <p>{matches.length ? 'Shared words and skill tags are shown below.' : 'No matching words or tags. Choose any relevant bullets.'}</p>
              {#if remaining.length}<button class="btn" onclick={() => remaining.forEach(m => include(m.entry, m.bullet))}>Add matches</button>{/if}
            </div>
          {/if}
          {#each library as entry (entry.id)}
            <article>
              <h4>{entry.title}</h4><p>{entry.details}</p>
              {#each entry.bullets as bullet (bullet.id)}
                {@const reasons = matches.find(m => m.bullet.id === bullet.id)?.reasons}
                <label class="choice">
                  <input type="checkbox" checked={selected.has(bullet.id)} aria-label={bullet.text}
                    onchange={(e) => e.currentTarget.checked ? include(entry, bullet) : remove(bullet.id)} />
                  <span>{bullet.text}{#if reasons}<small>Matches: {reasons.join(', ')}</small>{/if}</span>
                </label>
              {/each}
            </article>
          {/each}
        </section>
      {/if}
      <section class="selection" aria-label="Selected experience">
        <div class="row">
          <h3>{saved ? (saved.submitted ? 'Submitted' : 'Saved draft') : 'Selected'} ({selected.size})</h3>
          <label class="plain"><input type="checkbox" bind:checked={plain} /> Plain text</label>
        </div>
        <p>{saved ? 'Read-only copy. Switch to Current draft to continue editing.' : 'Edit just for this job. Copy into Google Docs or Word, then save the wording you used.'}</p>
        {#each sections as entry, index (entry.id)}
          <article>
            <div class="row"><h4>{entry.title}</h4>
              {#if !saved && index}<button class="link" onclick={() => move(draft, index)}>Move section up</button>{/if}
            </div>
            <p>{entry.details}</p>
            {#each entry.bullets as bullet, i (bullet.id)}
              <div class="line">
                {#if saved}<p class="archived">• {bullet.text}</p>
                {:else}
                  <textarea class="control" rows="2" aria-label="Selected bullet {i + 1}" bind:value={bullet.text} oninput={changed}></textarea>
                {/if}
                <div class="actions">
                  <button class="link" disabled={!bullet.text.trim()} onclick={() => copy(bulletContent(bullet.text))}>Copy bullet</button>
                  {#if !saved}
                    {#if i}<button class="link" aria-label="Move bullet {i + 1} up" onclick={() => move(entry.bullets, i)}>Move up</button>{/if}
                    <button class="link" onclick={() => remove(bullet.id)}>Remove</button>
                  {/if}
                </div>
              </div>
            {/each}
            <button class="btn" disabled={!complete(entry)} onclick={() => copy(sectionContent([entry], false))}>Copy bullets only</button>
            <button class="link" disabled={!complete(entry)} onclick={() => copy(sectionContent([entry]))}>Copy experience</button>
          </article>
        {:else}
          <p class="blank">{saved ? 'This draft was empty.' : 'Selected bullets will appear here in the order you choose them.'}</p>
        {/each}
      </section>
    </fieldset>
    <div class="dialog-actions">
      {#if error}<p role="alert" class="alert">{error}</p>{/if}
      {#if fallback}
        <label class="field">Clipboard unavailable. Select and copy the text manually.
          <textarea readonly rows="3" value={fallback} onfocus={(e) => e.currentTarget.select()}></textarea>
        </label>
      {/if}
      <p role="status">{notice || (!valid ? 'Remove or fill in blank bullets.' : dirty ? 'Unsaved changes' : '')}</p>
      {#if !saved}
        <button class="btn" disabled={saving || !valid || !dirty} onclick={() => save(false)}>Save draft</button>
        <button class="btn" disabled={saving || !valid || !draft.length || (!dirty && versions[0]?.submitted)} onclick={() => save(true)}>Save as submitted</button>
      {/if}
      <button class="btn primary" disabled={!sections.length || !valid} onclick={() => copy(sectionContent(sections))}>Copy all</button>
    </div>
  {/if}
</Modal>

{#if managing}
  <ExperienceModal {store} onClose={() => managing = false} />
{/if}

<style>
  .context, .row, .actions, .plain { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
  .context, .row { justify-content: space-between; }
  .context { padding: 12px var(--pad); border-bottom: 1px solid var(--border); align-items: start; }
  .context > :first-child { flex: 1 1 210px; min-width: 0; }
  .context select { width: auto; max-width: 100%; font-size: .875rem; }
  summary { color: var(--link); font-weight: 650; padding: 9px 0; }
  details p { white-space: pre-wrap; max-height: 22dvh; overflow: auto; }
  fieldset { padding: 0; margin: 0; min-width: 0; border: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  section { padding: 18px var(--pad) 24px; max-height: 51dvh; overflow-y: auto; }
  .library { border-right: 1px solid var(--border); }
  .history { grid-template-columns: minmax(0, 1fr); }
  .selection { background: var(--bg); }
  h3 { font: 520 1.5rem/1.2 var(--serif); }
  h4 { margin: 0; font-weight: 650; }
  p, .plain { font-size: .9rem; color: var(--muted); }
  .plain, .link { cursor: pointer; min-height: 40px; }
  .link { color: var(--link); font-size: .875rem; font-weight: 650; padding: 0 4px; }
  .link:hover { text-decoration: underline; }
  button:disabled { cursor: default; }
  article { border-top: 1px solid var(--border); padding-top: 14px; margin-top: 16px; }
  .choice { display: flex; gap: 10px; padding: 10px 0; cursor: pointer; }
  input[type=checkbox] { width: 19px; height: 19px; flex: none; accent-color: var(--accent); margin: 3px 0 0; }
  small { display: block; margin-top: 4px; color: var(--link); font-weight: 600; }
  .match, .blank { background: var(--surface-2); border-radius: 10px; padding: 12px; margin-top: 10px; }
  .match p { flex: 1 1 165px; }
  .line { margin: 10px 0; }
  .line textarea { display: block; field-sizing: content; min-height: 70px; max-height: 240px; }
  .archived { color: var(--ink); white-space: pre-wrap; font-size: 1rem; }
  .dialog-actions { position: sticky; bottom: 0; }
  .dialog-actions [role=status] { margin-right: auto; }
  .dialog-actions .field, .alert { flex-basis: 100%; }
  .alert { color: var(--danger); }
  .switch { display: none; }
  @media (max-width: 780px) {
    .switch { display: flex; padding: 4px; border-bottom: 1px solid var(--border); }
    .switch button { flex: 1; min-height: 44px; font-weight: 650; border-radius: 10px; }
    .switch [aria-pressed=true] { background: var(--chip); }
    fieldset { display: block; }
    .library { border: 0; }
    .showSelection .library, fieldset:not(.showSelection, .history) .selection { display: none; }
    section { max-height: clamp(200px, 92dvh - 475px, 55dvh); }
    .dialog-actions { padding: 10px var(--pad); gap: 5px; }
    .dialog-actions [role=status] { flex-basis: 100%; }
    .dialog-actions button { padding-inline: 11px; font-size: .875rem; flex: 1 1 auto; }
    .dialog-actions [role=status]:empty { display: none; }
  }
</style>

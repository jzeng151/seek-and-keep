<script lang="ts">
  import { onMount } from 'svelte'
  import Modal from '../Modal.svelte'
  import DialogHeader from '../DialogHeader.svelte'
  import ExperienceForm from './ExperienceForm.svelte'
  import ImportResume from './ImportResume.svelte'
  import { newExperience, type LibraryEntry } from '../../logic/experience'
  import type { ExperienceStore } from '../../stores/experience.svelte'
  import Plus from '@lucide/svelte/icons/plus'

  let { store, onClose }: { store: ExperienceStore; onClose: () => void } = $props()
  const library = $derived(store.library)
  let editing = $state<LibraryEntry[] | null>(null)
  let removing = $state<string | null>(null)
  const saving = $derived(store.libraryBusy)
  const error = $derived(store.libraryError)
  let filter = $state('')
  let importing = $state(false)
  let text = $state('')
  let review = $state<{ source: string; entries: LibraryEntry[]; attemptedIds?: readonly string[] } | null>(null)
  const title = $derived(importing ? (editing ? 'Review experiences' : 'Import résumé')
    : editing ? (editing[0].revision ? 'Edit experience' : 'Add experience') : 'Experience library')
  const visible = $derived(library.filter(entry =>
    [entry.title, entry.details, ...entry.bullets.flatMap(b => [b.text, b.tags])]
      .some(field => field.toLowerCase().includes(filter.trim().toLowerCase()))))

  onMount(() => { void store.loadLibrary() })

  function edit(entry = newExperience()) {
    removing = null
    store.libraryError = ''
    editing = [$state.snapshot(entry)]
  }
  function reviewImport(entries: LibraryEntry[]) {
    // Going back to the same source keeps corrections and the IDs needed to
    // reconcile a retry if the previous insert succeeded but its response was lost.
    if (review?.source !== text) {
      if (review?.attemptedIds && !window.confirm('The previous save may have completed. Discard that review and start a new import?')) return
      review = { source: text, entries }
    }
    editing = review.entries
  }
  function finish() {
    importing = false
    review = null
    text = ''
    editing = null
    store.libraryError = ''
  }
  async function save(entries: LibraryEntry[]) {
    // Removing entries after a lost response must not shrink the batch we verify.
    if (review) review.attemptedIds ??= entries.map(entry => entry.id)
    if (!await store.saveExperiences(entries, review?.attemptedIds)) return
    finish()
    filter = ''
  }
  function close() {
    if (saving && store.libraryLoaded) return
    if ((editing || text) && !window.confirm('Discard the unsaved experience?')) return
    onClose()
  }
</script>

<Modal label="Experience library" width={760} onClose={close}>
  <DialogHeader {title}
    subtitle="Keep the accomplishments you want to reuse across applications." onClose={close} />
  {#if error}<p class="error alert" role="alert">{error}</p>{/if}
  {#if !store.libraryLoaded}
    <div class="dialog-body">
      {#if error}<button class="btn" onclick={() => store.loadLibrary()}>Retry</button>{:else}<p role="status">Loading experiences…</p>{/if}
    </div>
  {:else if editing}
    <ExperienceForm entries={editing} {importing} {saving} onSave={save} onCancel={() => { editing = null; store.libraryError = '' }} />
  {:else if importing}
    <ImportResume bind:text onReview={reviewImport} onCancel={finish} />
  {:else}
    <div class="dialog-body">
      <div class="tools">
        {#if library.length}<input class="control" type="search" aria-label="Search experience library" placeholder="Search titles, bullets or skills" bind:value={filter} />{/if}
        <button class="btn" disabled={saving} onclick={() => { importing = true; removing = null; store.libraryError = '' }}>Import résumé</button>
        <button class="btn primary" disabled={saving} onclick={() => edit()}><Plus size={17} /> Add experience</button>
      </div>
      {#each visible as entry (entry.id)}
        <article>
          <div class="tools">
            <div class="identity"><h3>{entry.title}</h3><p>{entry.details}</p></div>
            <button class="link" disabled={saving} onclick={() => edit(entry)}>Edit</button>
            <button class="link danger" disabled={saving} onclick={() => removing = entry.id}>Delete</button>
          </div>
          {#if removing === entry.id}
            <div class="tools confirm">
              <p>Remove this experience from your library? Saved selections won’t change.</p>
              <button class="btn" disabled={saving} onclick={() => removing = null}>Cancel</button>
              <button class="btn danger" disabled={saving} onclick={() => store.remove(entry)}>Confirm delete</button>
            </div>
          {/if}
          <ul>{#each entry.bullets as bullet (bullet.id)}
            <li>{bullet.text}{#if bullet.tags}<small>{bullet.tags}</small>{/if}</li>
          {/each}</ul>
        </article>
      {:else}
        <p>{library.length ? 'No matching experiences. Try another search.' : 'Start with a job, project or volunteer role. Add a separate bullet for each accomplishment.'}</p>
      {/each}
    </div>
  {/if}
</Modal>

<style>
  article { padding-top: 15px; border-top: 1px solid var(--border); }
  .tools { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
  .tools input, .identity { min-width: 0; flex: 1 1 190px; }
  h3 { font: 550 1.375rem/1.2 var(--serif); }
  p, small { color: var(--muted); }
  .error { padding: 12px var(--pad); color: var(--danger); background: var(--surface); position: sticky; top: 0; }
  ul { margin: 10px 0 0; padding-left: 20px; }
  li + li { margin-top: 9px; }
  small { display: block; margin-top: 2px; }
  .link { min-height: 44px; padding-inline: 6px; color: var(--link); font-weight: 600; }
  .link:hover { text-decoration: underline; }
  .danger { color: var(--danger); }
  .confirm { padding: 12px; background: var(--surface-2); border-radius: 10px; }
</style>

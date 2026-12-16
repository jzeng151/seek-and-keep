<script lang="ts">
  import { newBullet, cleanExperience, type LibraryEntry } from '../../logic/experience'
  import Plus from '@lucide/svelte/icons/plus'

  let { entries, importing, saving, onSave, onCancel }: {
    entries: LibraryEntry[]
    importing: boolean
    saving: boolean
    onSave: (entries: LibraryEntry[]) => void
    onCancel: () => void
  } = $props()
  const valid = $derived(entries.every(entry => entry.title.trim() && entry.bullets.every(b => b.text.trim())))
</script>

<form onsubmit={(e) => { e.preventDefault(); if (valid && !saving) onSave(entries.map(cleanExperience)) }}>
  <fieldset disabled={saving}>
    <div class="dialog-body">
      {#if importing}<p>Check each group. Only the titles, details and bullets shown here will be added to your library.</p>{/if}
      {#each entries as entry, index (entry.id)}
        <section>
          {#if entries.length > 1}
            <div class="row">
              <strong>Experience {index + 1}</strong>
              <button type="button" aria-label="Remove experience {index + 1}" onclick={() => entries.splice(index, 1)}>Remove experience</button>
            </div>
          {/if}
          <label class="field">Experience title
            <input required bind:value={entry.title} placeholder="Job title, project or other experience" />
          </label>
          <label class="field">Organization and dates (optional)
            <input bind:value={entry.details} placeholder="Company or school · 2022–2025" />
          </label>
          <details>
            <summary>What else could I include?</summary>
            <p>Did you train someone, improve a process or handle a busy shift? Describe what you did and what changed. Include numbers only if you can verify them.</p>
          </details>
          {#each entry.bullets as bullet, i (bullet.id)}
            <div class="bullet">
              <label class="field">Bullet {i + 1}
                <textarea required rows="2" bind:value={bullet.text} placeholder="Describe one accomplishment"></textarea>
              </label>
              <div class="row">
                <input class="control" aria-label="Skill tags for bullet {i + 1}" placeholder="Skill tags, separated by commas" bind:value={bullet.tags} />
                {#if entry.bullets.length > 1}
                  <button type="button" aria-label="Remove bullet {i + 1}" onclick={() => entry.bullets.splice(i, 1)}>Remove</button>
                {/if}
              </div>
            </div>
          {/each}
          <button class="btn" type="button" onclick={() => entry.bullets.push(newBullet())}><Plus size={16} /> Add bullet</button>
        </section>
      {/each}
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn" onclick={onCancel}>{importing ? 'Back to text' : 'Cancel'}</button>
      <button class="btn primary" disabled={!valid || saving}>{saving ? 'Saving…' : entries.length > 1 ? `Save ${entries.length} experiences` : 'Save experience'}</button>
    </div>
  </fieldset>
</form>

<style>
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  section, .bullet { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
  .bullet { gap: 7px; border-top: 1px solid var(--hairline); padding-top: 14px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .row input { flex: 1; }
  .bullet button { flex: none; }
  .row button { min-height: 44px; color: var(--danger); font-size: .875rem; }
  section > button { justify-self: start; }
  summary { color: var(--link); font-size: .9375rem; font-weight: 600; }
  p { margin-top: 6px; font-size: .9375rem; color: var(--muted); }
  .dialog-actions { position: sticky; bottom: 0; }
</style>

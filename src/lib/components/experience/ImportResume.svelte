<script lang="ts">
  import { parseExperiences, type LibraryEntry } from '../../logic/experience'

  let { text = $bindable(), onReview, onCancel }: {
    text: string
    onReview: (entries: LibraryEntry[]) => void
    onCancel: () => void
  } = $props()
  let error = $state('')

  function review() {
    const entries = parseExperiences(text)
    if (!entries.length) error = 'Add an accomplishment on a new line, starting with a dash.'
    else if (entries.reduce((n, e) => n + e.bullets.length, 0) > 200) error = 'Import up to 200 bullets at a time.'
    else onReview(entries)
  }
</script>

<div class="dialog-body">
  <p>Paste your résumé. Only experiences you review and save go into your account.</p>
  {#if error}<p role="alert" class="alert">{error}</p>{/if}
  <label class="field">Résumé text
    <textarea rows="10" maxlength="80000" bind:value={text} placeholder={'Job title or project\nOrganization and dates\n- First accomplishment\n- Second accomplishment'}></textarea>
  </label>
  <p>Check line breaks and remove contact details. Put a title above each list and start bullets with • or -. You can correct the groups before saving.</p>
</div>
<div class="dialog-actions">
  <button class="btn" onclick={onCancel}>Cancel</button>
  <button class="btn primary" disabled={!text.trim()} onclick={review}>Review experiences</button>
</div>

<style>
  p:not(.alert) { color: var(--muted); font-size: .9375rem; }
</style>

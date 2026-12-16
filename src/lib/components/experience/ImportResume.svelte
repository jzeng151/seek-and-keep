<script lang="ts">
  import { parseExperiences, type LibraryEntry } from '../../logic/experience'
  import { validateDocumentFile } from '../../logic/documents'

  let { text = $bindable(), onReview, onCancel }: {
    text: string
    onReview: (entries: LibraryEntry[]) => void
    onCancel: () => void
  } = $props()
  let reading = $state(false)
  let error = $state('')

  async function read(input: HTMLInputElement) {
    const file = input.files?.[0]
    if (!file) return
    input.value = ''
    error = validateDocumentFile(file) ?? ''
    if (error || (text.trim() && !window.confirm('Replace the text below with this file’s contents?'))) return
    reading = true
    try {
      const { readResume } = await import('../../logic/readResume')
      text = await readResume(file)
    } catch (e) {
      error = e instanceof Error ? e.message : 'Could not read this résumé. Paste text instead.'
    } finally { reading = false }
  }

  function review() {
    const entries = parseExperiences(text)
    if (!entries.length) error = 'Add an accomplishment on a new line, starting with a dash.'
    else if (entries.reduce((n, e) => n + e.bullets.length, 0) > 200) error = 'Import up to 200 bullets at a time.'
    else onReview(entries)
  }
</script>

<div class="dialog-body">
  <p>Choose a text-based PDF or DOCX, or paste your résumé. The file stays on this device. Only experiences you review and save go into your account.</p>
  <label class="field">Résumé file (PDF or DOCX, max 5 MB)
    <input type="file" accept=".pdf,.docx" disabled={reading} onchange={(e) => read(e.currentTarget)} />
  </label>
  {#if reading}<p role="status">Reading résumé…</p>{/if}
  {#if error}<p role="alert" class="alert">{error}</p>{/if}
  <label class="field">Résumé text
    <textarea rows="10" maxlength="80000" readonly={reading} bind:value={text} placeholder={'Job title or project\nOrganization and dates\n- First accomplishment\n- Second accomplishment'}></textarea>
  </label>
  <p>Check line breaks and remove contact details. Put a title above each list and start bullets with • or -. You can correct the groups before saving.</p>
</div>
<div class="dialog-actions">
  <button class="btn" disabled={reading} onclick={onCancel}>Cancel</button>
  <button class="btn primary" disabled={reading || !text.trim()} onclick={review}>Review experiences</button>
</div>

<style>
  p:not(.alert) { color: var(--muted); font-size: .9375rem; }
  input[type=file] { padding: 7px; font-size: .875rem; }
</style>

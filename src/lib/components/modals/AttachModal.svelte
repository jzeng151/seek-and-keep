<script lang="ts">
  import type { Document, DocumentType } from '../../types'
  import Modal from '../Modal.svelte'

  import DialogHeader from '../DialogHeader.svelte'
  import Check from '@lucide/svelte/icons/check'

  interface Props {
    company: string
    error?: string | null
    role: string
    resumes: Document[]
    covers: Document[]
    resumeId: string | null
    coverId: string | null
    onPick: (kind: DocumentType, documentId: string | null) => void
    onOpenDocuments: () => void
    onClose: () => void
  }
  let { company, role, error, resumes, covers, resumeId, coverId, onPick, onOpenDocuments, onClose }: Props =
    $props()

</script>

<Modal label="Attach documents" width={510} {onClose}>
  <DialogHeader title="Attach documents" subtitle="{company} · {role}" {onClose} />
  <div class="dialog-body">
    {#if error}<div role="alert" class="alert">{error}</div>{/if}
    {#each [resumes, covers] as rows, i}
      {@const kind = i ? 'cover' : 'resume'}
      {@const selection = i ? coverId : resumeId}
      <section>
        <h3 class="subheading">{i ? 'Cover letter' : 'Résumé'}</h3>
        {#each rows as doc (doc.id)}
          <button class="option" aria-pressed={doc.id === selection} onclick={() => onPick(kind, doc.id)}>
            <span>{doc.name} <small>{doc.role}</small></span>
            {#if doc.id === selection}<Check size={18} />{/if}
          </button>
        {:else}
          <p>Add a {i ? 'cover letter' : 'résumé'} in Documents to use it here.</p>
        {/each}
        {#if selection}
          <button class="remove" onclick={() => onPick(kind, null)}>Remove {i ? 'cover letter' : 'résumé'}</button>
        {/if}
      </section>
    {/each}
  </div>
  <div class="dialog-actions">
    <button class="btn" onclick={onOpenDocuments}>Manage documents</button>
    <button class="btn primary" onclick={onClose}>Done</button>
  </div>
</Modal>

<style>
  .option { display: flex; justify-content: space-between; align-items: center; text-align: left; width: 100%; margin: 6px 0; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border); font-size: 14px; font-weight: 650; }
  .option:hover { background: var(--surface-2); }
  .option[aria-pressed=true] { border-color: var(--link); color: var(--link); background: var(--chip); }
  .remove { min-height: 44px; }
  .remove, p, small { display: block; font-size: 13px; font-weight: 450; color: var(--muted); }
  .dialog-actions { justify-content: space-between; }
</style>

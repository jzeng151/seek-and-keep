<script lang="ts">
  import type { Template, TemplateType } from '../../types'
  import Modal from '../Modal.svelte'

  interface Props {
    company: string
    role: string
    resumes: Template[]
    covers: Template[]
    resumeId: string | null
    coverId: string | null
    onPick: (kind: TemplateType, templateId: string | null) => void
    onOpenTemplates: () => void
    onClose: () => void
  }
  let { company, role, resumes, covers, resumeId, coverId, onPick, onOpenTemplates, onClose }: Props =
    $props()

  const selectedRow = 'border-color:var(--accent);background:var(--surface-2)'
  const row = 'border-color:var(--border);background:var(--surface)'
  const selectedDot = 'border-color:var(--accent);color:var(--accent);font-size:9px'
  const dot = 'border-color:var(--border-2);color:transparent;font-size:9px'
</script>

<Modal label="Attach documents" width={520} {onClose}>
  <div style="padding:20px 24px;border-bottom:1px solid var(--hairline);display:flex;align-items:center">
    <div>
      <div style="font-size:16px;font-weight:700;color:var(--ink)">Attach documents</div>
      <div style="font-size:12.5px;color:var(--faint);margin-top:1px">{company} · {role}</div>
    </div>
    <button onclick={onClose} aria-label="Close" style="margin-left:auto;font-size:20px;color:var(--muted);line-height:1;width:32px;height:32px"><span aria-hidden="true">✕</span></button>
  </div>
  <div style="padding:18px 24px;overflow:auto">
    <div style="font-size:12px;font-weight:700;letter-spacing:.5px;color:var(--muted);margin-bottom:9px">RÉSUMÉ</div>
    <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:18px">
      {#each resumes as t (t.id)}
        {@const sel = resumeId === t.id}
        <button
          onclick={() => onPick('resume', t.id)}
          aria-pressed={sel}
          style="display:flex;align-items:center;gap:11px;padding:11px 13px;border-radius:9px;text-align:left;border:1px solid;{sel ? selectedRow : row}"
        >
          <span aria-hidden="true" style="width:16px;height:16px;border-radius:50%;border:1.5px solid;flex:none;display:flex;align-items:center;justify-content:center;{sel ? selectedDot : dot}">{sel ? '●' : ''}</span>
          <span style="flex:1"><span style="display:block;font-size:13.5px;font-weight:600;color:var(--ink)">{t.name}</span><span style="display:block;font-size:11.5px;color:var(--faint)">{t.role}</span></span>
        </button>
      {/each}
      <button onclick={() => onPick('resume', null)} style="font-size:12px;color:var(--muted);text-align:left;padding:6px 2px">Remove résumé</button>
    </div>
    <div style="font-size:12px;font-weight:700;letter-spacing:.5px;color:var(--muted);margin-bottom:9px">COVER LETTER</div>
    <div style="display:flex;flex-direction:column;gap:7px">
      {#each covers as t (t.id)}
        {@const sel = coverId === t.id}
        <button
          onclick={() => onPick('cover', t.id)}
          aria-pressed={sel}
          style="display:flex;align-items:center;gap:11px;padding:11px 13px;border-radius:9px;text-align:left;border:1px solid;{sel ? selectedRow : row}"
        >
          <span aria-hidden="true" style="width:16px;height:16px;border-radius:50%;border:1.5px solid;flex:none;display:flex;align-items:center;justify-content:center;{sel ? selectedDot : dot}">{sel ? '●' : ''}</span>
          <span style="flex:1"><span style="display:block;font-size:13.5px;font-weight:600;color:var(--ink)">{t.name}</span><span style="display:block;font-size:11.5px;color:var(--faint)">{t.role}</span></span>
        </button>
      {/each}
      <button onclick={() => onPick('cover', null)} style="font-size:12px;color:var(--muted);text-align:left;padding:6px 2px">Remove cover letter</button>
    </div>
  </div>
  <div style="padding:14px 24px;border-top:1px solid var(--hairline);display:flex;align-items:center;background:var(--surface-2)">
    <button onclick={onOpenTemplates} style="font-size:12.5px;font-weight:600;color:var(--link)">+ Manage templates</button>
    <button onclick={onClose} style="margin-left:auto;height:40px;padding:0 18px;border-radius:9px;font-size:13px;font-weight:700;background:var(--accent);color:var(--accent-ink)">Done</button>
  </div>
</Modal>

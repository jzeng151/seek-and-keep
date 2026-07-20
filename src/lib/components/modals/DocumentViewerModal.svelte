<script lang="ts">
  import Modal from '../Modal.svelte'

  interface Props {
    url: string
    name: string
    onClose: () => void
  }
  let { url, name, onClose }: Props = $props()

  const title = $derived(name || 'Document')
</script>

<Modal label={title} width={920} {onClose}>
  <div style="padding:14px 20px;border-bottom:1px solid var(--hairline);display:flex;align-items:center;gap:12px">
    <div style="font-size:14px;font-weight:700;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">{title}</div>
    <a href={url} target="_blank" rel="noopener" style="font-size:12.5px;font-weight:600;color:var(--link)">Open in new tab ›</a>
    <button onclick={onClose} aria-label="Close document viewer" style="font-size:20px;color:var(--muted);line-height:1;width:32px;height:32px"><span aria-hidden="true">✕</span></button>
  </div>
  <iframe {title} src={url} style="border:none;width:100%;height:78vh;background:var(--surface-2)"></iframe>
</Modal>

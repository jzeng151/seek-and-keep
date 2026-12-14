<script lang="ts">
  import X from '@lucide/svelte/icons/x'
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
  <div>
    <strong>{title}</strong>
    <a href={url} target="_blank" rel="noopener">Open in new tab</a>
    <button class="icon-btn" onclick={onClose} aria-label="Close document viewer"><X size={20} /></button>
  </div>
  <iframe {title} src={url}></iframe>
</Modal>

<style>
  div { padding: 10px 16px 10px var(--pad); display: flex; gap: 14px; align-items: center; }
  strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
  a { font-size: 14px; font-weight: 600; }
  iframe { display: block; width: 100%; height: 78dvh; border: none; }
</style>

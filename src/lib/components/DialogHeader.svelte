<script lang="ts">
  import X from '@lucide/svelte/icons/x'

  interface Props {
    title: string
    subtitle?: string
    closeLabel?: string
    onClose: () => void
  }
  let { title, subtitle, closeLabel = 'Close', onClose }: Props = $props()
</script>

<div class="dialog-header">
  <div>
    <h2>{title}</h2>
    {#if subtitle}<p>{subtitle}</p>{/if}
  </div>
  <button class="icon-btn" aria-label={closeLabel} onclick={onClose}><X size={20} /></button>
</div>

<style>
  .dialog-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding: 26px var(--pad) 18px;
    border-bottom: 1px solid var(--hairline);
  }
  h2 { font: 550 30px/1.12 var(--serif); letter-spacing: -.04em; }
  p { font-size: 14px; color: var(--muted); margin-top: 4px; }
  .icon-btn { margin: -9px -10px 0 0; }
</style>

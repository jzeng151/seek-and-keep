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
    background: linear-gradient(105deg, var(--surface-2), var(--horizon));
    border-bottom: 1px solid var(--hairline);
  }
  h2 { font: var(--section-title); letter-spacing: -.013em; }
  p { font-size: .9375rem; color: var(--muted); margin-top: 5px; line-height: 1.55; }
  .icon-btn { margin: -9px -10px 0 0; }
</style>

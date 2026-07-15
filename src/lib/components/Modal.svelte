<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    label: string
    width: number
    onClose: () => void
    children: Snippet
  }
  let { label, width, onClose, children }: Props = $props()

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') onClose()
  }
</script>

<svelte:window on:keydown={onKey} />

<!-- Backdrop click dismisses; Esc is handled on window above. -->
<!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
<div
  class="backdrop"
  role="presentation"
  onclick={onClose}
  style="position:fixed;inset:0;z-index:100;background:rgba(10,10,12,.5);display:flex;align-items:center;justify-content:center"
>
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    role="dialog"
    aria-modal="true"
    aria-label={label}
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    style="background:var(--surface);width:{width}px;max-width:100%;max-height:90vh;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.4)"
  >
    {@render children()}
  </div>
</div>

<style>
  .backdrop {
    padding: 32px;
  }
  @media (max-width: 679px) {
    .backdrop {
      padding: 14px;
    }
  }
</style>

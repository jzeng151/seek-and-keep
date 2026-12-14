<script lang="ts">
  import { onMount, type Snippet } from 'svelte'

  interface Props {
    label: string
    width: number
    onClose: () => void
    children: Snippet
  }
  let { label, width, onClose, children }: Props = $props()
  let dialog: HTMLDialogElement

  onMount(() => {
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  })
</script>

<dialog bind:this={dialog} aria-label={label} style:width="{width}px" closedby="any" oncancel={(e) => { e.preventDefault(); onClose() }}>
  {@render children()}
</dialog>

<style>
  dialog {
    --pad: clamp(18px, 4vw, 26px);
    border: none;
    border-radius: 20px;
    padding: 0;
    background: var(--surface);
    color: var(--ink);
    max-width: calc(100% - 28px);
    max-height: 92dvh;
    overflow-wrap: anywhere;
    box-shadow: 0 28px 80px #071d2840;
    animation: arrive .24s var(--ease);
  }
  dialog::backdrop { background: #03091dbf; backdrop-filter: blur(6px); }
  dialog :global(.dialog-body) { display: grid; gap: 18px; padding: 22px var(--pad); }
  dialog :global(.dialog-actions) {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 10px;
    background: var(--surface-2);
    padding: 16px var(--pad);
    border-top: 1px solid var(--hairline);
  }
  dialog :global(.subheading) { font-weight: 700; font-size: 15px; margin-bottom: 8px; }
  @keyframes arrive { from { opacity: 0; transform: translateY(12px); } }
</style>

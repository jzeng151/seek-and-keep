<script lang="ts">
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import Search from '@lucide/svelte/icons/search'
  import Folder from '@lucide/svelte/icons/folder'
  import LogOut from '@lucide/svelte/icons/log-out'
  import Plus from '@lucide/svelte/icons/plus'
  import Brand from './Brand.svelte'

  interface Props {
    query: string
    documentCount: number
    dark: boolean
    userEmail: string
    onQuery: (value: string) => void
    onOpenDocuments: () => void
    onOpenAddJob: () => void
    onToggleDark: () => void
    onSignOut: () => void
  }
  let { query, documentCount, dark, userEmail, onQuery, onOpenDocuments, onOpenAddJob, onToggleDark, onSignOut }: Props = $props()
  const initial = $derived((userEmail.trim()[0] ?? '?').toUpperCase())
  let menuOpen = $state(false)
  let trigger: HTMLButtonElement

  function onKey(e: KeyboardEvent) {
    if (menuOpen && e.key === 'Escape') {
      menuOpen = false
      trigger.focus()
    }
  }
</script>

<svelte:window onclick={() => (menuOpen = false)} onkeydown={onKey} />

<header>
  <div class="inner">
    <Brand />
    <div class="search" role="search">
      <Search size={18} />
      <input value={query} oninput={(e) => onQuery(e.currentTarget.value)} type="search"
        aria-label="Search applications by company, role, or location" placeholder="Search" />
    </div>
    <button class="btn docs" onclick={onOpenDocuments} title="Documents">
      <Folder size={18} /><span>Documents</span> <small>{documentCount}</small>
    </button>
    <button class="btn primary" aria-label="+ Add job" onclick={onOpenAddJob}><Plus size={18} /> Add job</button>
    <button class="icon-btn theme" onclick={onToggleDark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
      {#if dark}<Sun size={19} />{:else}<Moon size={19} />{/if}
    </button>
    <div class="account">
      <button class="avatar" bind:this={trigger} aria-expanded={menuOpen} aria-label="Account menu" title={userEmail}
        onclick={(e) => { e.stopPropagation(); menuOpen = !menuOpen }}>{initial}</button>
      {#if menuOpen}
        <div class="menu">
          Signed in as
          <strong>{userEmail}</strong>
          <button onclick={onSignOut}><LogOut size={16} /> Sign out</button>
        </div>
      {/if}
    </div>
  </div>
</header>

<style>
  header {
    background: var(--header-bg);
    border-bottom: 1px solid #ffffff14;
    --ink: #ede6d9;
    --muted: #c2cddb;
    --faint: #b8c8da;
    --chip: #30445c;
    --surface: #22344a;
    --accent: #f3b587;
    --accent-ink: #132236;
    --border: #8497ae;
    --danger: #ffb098;
    --focus: #ede6d9;
    color: var(--ink);
  }
  .primary:hover { background: #f6c59f; }
  .docs { background: transparent; }
  .docs:hover { background: var(--chip); }
  input { color-scheme: dark; }
  .inner { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 12px; max-width: var(--content); padding: 15px var(--space); margin-inline: auto; --logo-size: 1.625rem; }
  .search { display: flex; flex: 1 1 11rem; min-width: 0; gap: 10px; align-items: center; color: var(--muted); max-width: 390px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); margin: 0 auto 0 3%; padding: 0 13px; }
  .search:focus-within { outline: 2px solid var(--focus); }
  input { flex: 1; border: none; color: var(--ink); background: none; font-size: 1rem; min-height: 44px; outline: none; }
  .btn { white-space: nowrap; flex: none; }
  small { font-size: 12px; color: var(--muted); }
  .account { position: relative; }
  .avatar { background: var(--chip); font-weight: 700; border-radius: 50%; width: 44px; height: 44px; }
  .menu { position: absolute; top: 54px; right: 0; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; box-shadow: 0 10px 22px #0e241b17; padding: 18px 18px 6px; width: min(260px, 86vw); overflow-wrap: anywhere; color: var(--muted); font-size: 13px; z-index: 2; }
  strong { display: block; color: var(--ink); margin-bottom: 12px; }
  .menu button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; border-top: 1px solid var(--border); font-weight: 650; color: var(--danger); }
  @media (max-width: 64rem) {
    .inner { gap: 10px; --logo-size: 1.5rem; }
    .docs { margin-left: auto; }
    .search { order: 2; flex: 1 1 100%; margin: 0; max-width: none; }
  }
  @media (max-width: 48rem) {
    .inner { display: grid; grid-template-columns: minmax(0, 1fr) repeat(3, 44px); gap: 9px 6px; padding-block: 10px; --logo-size: 1.25rem; }
    .btn { gap: 5px; font-size: .875rem; }
    .docs { width: 44px; padding: 0; grid-column: 2; }
    .search { grid-column: 1 / 3; grid-row: 2; padding: 0 10px; }
    .search :global(svg) { flex: none; }
    .theme { grid-column: 3; grid-row: 1; }
    .account { grid-column: 4; grid-row: 1; }
    .primary { grid-row: 2; grid-column: 3 / 5; padding: 0 4px; white-space: normal; }
    .docs span, .docs small { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  }
  @media (max-width: 23rem) {
    .inner { column-gap: 3px; --logo-size: 1.0625rem; }
    .search { gap: 6px; padding: 0 8px; }
  }
</style>

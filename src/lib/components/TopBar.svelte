<script lang="ts">
  import { PRIMARY_BTN } from '../styles'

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
  let { query, documentCount, dark, userEmail, onQuery, onOpenDocuments, onOpenAddJob, onToggleDark, onSignOut }: Props =
    $props()

  const initial = $derived((userEmail.trim()[0] ?? '?').toUpperCase())

  let menuOpen = $state(false)
  function toggleMenu(e: MouseEvent) {
    e.stopPropagation()
    menuOpen = !menuOpen
  }
</script>

<svelte:window onclick={() => (menuOpen = false)} onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<header
  style="position:sticky;top:0;z-index:20;background:var(--header-bg);backdrop-filter:blur(10px);border-bottom:1px solid var(--border)"
>
  <div class="inner">
    <div
      style="display:flex;align-items:baseline;gap:2px;font-weight:700;font-size:19px;letter-spacing:-.6px;color:var(--ink)"
    >
      Seek and <span style="color:var(--brand)">Keep</span>
    </div>

    <div
      class="search"
      role="search"
      style="display:flex;align-items:center;gap:9px;height:40px;padding:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:9px"
    >
      <span aria-hidden="true" style="color:var(--faint);font-size:14px">⌕</span>
      <input
        value={query}
        oninput={(e) => onQuery(e.currentTarget.value)}
        type="search"
        aria-label="Search applications by company, role, or location"
        placeholder="Search company, role, location…"
        style="border:none;outline:none;background:none;width:100%;font-size:14px;color:var(--ink)"
      />
    </div>

    <div style="margin-left:auto;display:flex;align-items:center;gap:10px">
      <button
        onclick={onOpenDocuments}
        style="display:flex;align-items:center;gap:7px;height:40px;padding:0 14px;border:1px solid var(--border-2);border-radius:9px;background:var(--surface);font-size:13px;font-weight:600;color:var(--ink-2)"
      >
        <span aria-hidden="true" style="font-size:14px">📄</span> Documents
        <span style="color:var(--faint);font-weight:500">{documentCount}</span>
      </button>
      <button
        onclick={onOpenAddJob}
        style="height:40px;padding:0 16px;border-radius:9px;font-size:13px;font-weight:700;{PRIMARY_BTN}"
        >+ Add job</button
      >
      <button
        onclick={onToggleDark}
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        style="width:40px;height:40px;border-radius:9px;border:1px solid var(--border-2);background:var(--surface);display:flex;align-items:center;justify-content:center;font-size:15px;color:var(--ink-2)"
      >
        <span aria-hidden="true">{dark ? '☀' : '🌙'}</span>
      </button>
      <div style="position:relative">
        <button
          onclick={toggleMenu}
          aria-haspopup="true"
          aria-expanded={menuOpen}
          aria-label="Account menu"
          title={userEmail}
          style="width:38px;height:38px;border-radius:50%;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:var(--muted);border:1px solid var(--border-2)"
        >
          {initial}
        </button>
        {#if menuOpen}
          <div
            style="position:absolute;right:0;top:46px;min-width:210px;background:var(--surface);border:1px solid var(--border);border-radius:11px;box-shadow:0 16px 40px rgba(0,0,0,.18);padding:6px;z-index:30"
          >
            <div style="padding:8px 10px 9px;border-bottom:1px solid var(--hairline);margin-bottom:5px">
              <div style="font-size:11px;color:var(--faint)">Signed in as</div>
              <div style="font-size:13px;font-weight:600;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{userEmail}</div>
            </div>
            <button
              onclick={() => { onSignOut(); menuOpen = false }}
              style="width:100%;text-align:left;padding:8px 10px;border-radius:7px;font-size:13px;font-weight:600;color:var(--ink-2);background:none"
              >Sign out</button
            >
          </div>
        {/if}
      </div>
    </div>
  </div>
</header>

<style>
  .inner {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    padding: 14px 28px;
  }
  .search {
    flex: 1 1 200px;
    max-width: 400px;
    order: 0;
  }
  @media (max-width: 679px) {
    .inner {
      padding: 11px 16px;
    }
  }
  @media (max-width: 619px) {
    .search {
      flex: 1 1 100%;
      max-width: none;
      order: 9;
    }
  }
</style>

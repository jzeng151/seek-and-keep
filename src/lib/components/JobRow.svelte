<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import FileText from '@lucide/svelte/icons/file-text'
  import ListChecks from '@lucide/svelte/icons/list-checks'
  import Mail from '@lucide/svelte/icons/mail'
  import MessageSquare from '@lucide/svelte/icons/message-square'
  import CalendarDays from '@lucide/svelte/icons/calendar-days'
  import { STATUSES, type Status } from '../types'
  import type { DecoratedJob } from '../logic/jobs'

  interface Props {
    job: DecoratedJob
    onViewJD: () => void
    onTailor: () => void
    onStatus: (status: Status) => void
    onAttach: () => void
    onToggleEmail: () => void
    onToggleText: () => void
  }
  let { job, onViewJD, onTailor, onStatus, onAttach, onToggleEmail, onToggleText }: Props = $props()
</script>

<div class="row" role="listitem">
  <div class="main">
    <button class="description" onclick={onViewJD}>
      <span class="sr-only">View job description for </span>
      <span class="monogram" aria-hidden="true">{job.initials}</span>
      <span class="identity">
        <strong>{job.company}{job.role === '—' ? '' : ` · ${job.role}`}</strong>
        <span>{job.metaLine}</span>
      </span>
      <span class="open"><ChevronRight size={16} /></span>
    </button>
    <label class="stage" style={job.statusStyle}>
      <select aria-label="Status for {job.company} {job.role}" value={job.status} onchange={(e) => onStatus(e.currentTarget.value as Status)}>
        {#each STATUSES as status}
          <option value={status}>{status}</option>
        {/each}
      </select>
      <ChevronDown size={14} />
    </label>
  </div>
  <div class="tools">
    <button class="tailor" onclick={onTailor}>
      <ListChecks size={16} /><span>Tailor résumé</span>
      <span class="sr-only"> for {job.company} {job.role}</span>
    </button>
    <button onclick={onAttach} title={job.resumeChipLabel}>
      <FileText size={15} /><span>{job.resumeChipLabel}</span>
      <span class="sr-only"> for {job.company} {job.role}</span>
    </button>
    <button onclick={onAttach} title={job.coverChipLabel}>
      <Mail size={15} /><span>{job.coverChipLabel}</span>
      <span class="sr-only"> for {job.company} {job.role}</span>
    </button>
    <details>
      <summary>More <ChevronDown size={14} /></summary>
      <div class="details">
        <div class="contacts">
          {#if job.hasContacts}
            {#each job.contactsAvatars as contact}
              <span aria-hidden="true">{contact.initials}</span>
            {/each}
            <a href={job.mailto} aria-label={job.mailAria}>{job.contactsLabel}</a>
          {:else}No contacts yet{/if}
        </div>
        <div class="reminders">
          Preferences
          <button aria-label={job.emailAria} title={job.emailAria} aria-pressed={job.notify.email} onclick={onToggleEmail}><Mail size={16} /></button>
          <button aria-label={job.textAria} title={job.textAria} aria-pressed={job.notify.text} onclick={onToggleText}><MessageSquare size={16} /></button>
        </div>
        <div class="next"><CalendarDays size={15} /> {job.nextText}</div>
      </div>
    </details>
  </div>
</div>

<style>
  .row { padding: 19px 0 10px; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }
  .main, .description, .tools, .tools button, summary, .details, .contacts, .reminders, .next { display: flex; align-items: center; }
  .main { gap: 10px; }
  .description { flex: 1; text-align: left; gap: 14px; }
  .description:hover strong { color: var(--link); text-decoration: underline; text-underline-offset: .22em; }
  .monogram, .contacts span { display: grid; place-items: center; background: var(--chip); color: var(--ink-2); flex: none; }
  .monogram { height: 44px; width: 44px; font: 500 1.125rem/1 var(--serif); padding-top: 3px; border-radius: 50%; background: var(--horizon); }
  .identity { min-width: 0; text-wrap: pretty; font-size: .875rem; color: var(--muted); line-height: 1.55; }
  strong { display: block; color: var(--ink); font-size: 1.0625rem; margin-bottom: 2px; font-weight: 600; }
  .stage { position: relative; border-radius: 22px; flex: none; }
  .stage :global(svg) { position: absolute; top: 50%; right: 10px; transform: translateY(-50%); pointer-events: none; }
  select { appearance: none; border: none; border-radius: inherit; font-weight: 600; font-size: .875rem; background: transparent; padding: 0 29px 0 13px; min-height: 38px; field-sizing: content; }
  option { background: var(--surface); color: var(--ink); }
  .open { display: grid; place-items: center; width: 22px; height: 44px; color: var(--muted); }
  .tools { margin-left: 58px; gap: 0 20px; flex-wrap: wrap; position: relative; padding-right: 64px; }
  .tools button, summary, .details { gap: 6px; color: var(--muted); font-weight: 500; font-size: .875rem; min-height: 40px; }
  .tools > button { max-width: min(46%, 265px); }
  .tools .tailor { color: var(--link); font-weight: 650; max-width: 100%; }
  .tools button span { text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
  .tools :global(svg) { flex: none; }
  .tools button:hover, .open:hover, summary:hover { color: var(--link); text-decoration: underline; }
  details { flex: 1 0 100%; }
  summary { position: absolute; top: 0; right: 5px; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  details[open] summary :global(svg) { transform: rotate(180deg); }
  .details { flex-wrap: wrap; justify-content: space-between; padding: 8px 0; margin-right: -64px; border-top: 1px dashed var(--border); gap: 8px 16px; }
  .contacts span { width: 30px; height: 30px; border-radius: 50%; margin-right: -5px; border: 1px solid var(--surface); font-size: 11px; }
  .contacts a { margin-left: 12px; }
  .reminders, .next { gap: 6px; }
  .reminders button { width: 38px; justify-content: center; border: 1px solid var(--border); border-radius: 8px; }
  .reminders button[aria-pressed=true] { background: var(--accent); color: var(--accent-ink); }
  @media (max-width: 680px) {
    .main { align-items: start; }
    .description { align-items: start; gap: 10px; }
    .monogram { width: 36px; height: 36px; font-size: 16px; }
    .open { display: none; }
    strong { font-size: 1rem; }
    select { min-height: 44px; font-size: .8125rem; }
    .tools { margin-left: 0; gap: 0 12px; }
    .tools button, summary { min-height: 44px; }
    .tools > button { max-width: 100%; }
    .tools { padding-right: 68px; }
    .details { margin-right: -68px; }
    .reminders button { width: 44px; }
  }
  @media (max-width: 420px) { .monogram { display: none; } }
  @media (max-width: 23rem) {
    .main { flex-wrap: wrap; gap: 6px; }
    .description { flex-basis: 100%; }
  }
</style>

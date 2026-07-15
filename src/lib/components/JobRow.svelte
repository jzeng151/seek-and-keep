<script lang="ts">
  import type { DecoratedJob } from '../logic/jobs'

  interface Props {
    job: DecoratedJob
    onViewJD: () => void
    onAttach: () => void
    onToggleEmail: () => void
    onToggleText: () => void
  }
  let { job, onViewJD, onAttach, onToggleEmail, onToggleText }: Props = $props()
</script>

<div class="row" role="listitem" style="background:var(--surface);border:1px solid var(--border);border-radius:13px;padding:{job.rowPad}">
  <!-- top line -->
  <div style="display:flex;align-items:center;gap:14px">
    <div
      aria-hidden="true"
      style="width:42px;height:42px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;color:var(--muted);background:var(--chip);border:1px solid var(--border)"
    >
      {job.initials}
    </div>
    <div style="flex:1;min-width:0">
      <div
        style="font-size:15.5px;font-weight:700;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink)"
      >
        {job.company} · {job.role}
      </div>
      <div style="font-size:12.5px;color:var(--faint);margin-top:2px">{job.metaLine}</div>
    </div>
    <span style="font-size:12px;font-weight:700;padding:4px 12px;border-radius:20px;{job.statusStyle}">{job.statusLabel}</span>
    <button
      class="hoverable"
      onclick={onViewJD}
      aria-label={job.jdAria}
      style="height:36px;padding:0 13px;border-radius:8px;font-size:12.5px;font-weight:600;color:var(--ink-2);border:1px solid var(--border-2);background:var(--surface);white-space:nowrap"
      >View JD</button
    >
  </div>

  <!-- bottom line -->
  <div
    style="display:flex;align-items:center;gap:16px;margin-top:13px;padding-top:13px;border-top:1px solid var(--hairline);flex-wrap:wrap"
  >
    <!-- contacts -->
    <div style="display:flex;align-items:center;gap:9px;min-width:0">
      <div aria-hidden="true" style="display:flex">
        {#each job.contactsAvatars as c, i (i)}
          <span
            style="width:26px;height:26px;border-radius:50%;background:{c.color};border:2px solid var(--surface);margin-left:-7px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff"
            >{c.initials}</span
          >
        {/each}
      </div>
      <span style="font-size:12.5px;color:var(--muted);white-space:nowrap">{job.contactsLabel}</span>
      {#if job.hasContacts}
        <span style="display:flex;gap:5px">
          <a
            href={job.mailto}
            aria-label={job.mailAria}
            style="width:30px;height:30px;border-radius:7px;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--muted)"
            ><span aria-hidden="true">✉</span></a
          >
          <a
            href={job.smsto}
            aria-label={job.smsAria}
            style="width:30px;height:30px;border-radius:7px;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--muted)"
            ><span aria-hidden="true">💬</span></a
          >
        </span>
      {/if}
    </div>

    <!-- documents -->
    <div style="display:flex;align-items:center;gap:7px;margin-left:2px;flex-wrap:wrap">
      <button
        onclick={onAttach}
        aria-label={job.resumeAria}
        style="display:flex;align-items:center;gap:6px;min-height:30px;padding:4px 10px;border-radius:7px;font-size:12px;font-weight:600;{job.resumeChipStyle}"
        ><span aria-hidden="true" style="font-size:11px">📄</span>{job.resumeChipLabel}</button
      >
      <button
        onclick={onAttach}
        aria-label={job.coverAria}
        style="display:flex;align-items:center;gap:6px;min-height:30px;padding:4px 10px;border-radius:7px;font-size:12px;font-weight:600;{job.coverChipStyle}"
        ><span aria-hidden="true" style="font-size:11px">✎</span>{job.coverChipLabel}</button
      >
    </div>

    <!-- next action + notify -->
    <div style="margin-left:auto;display:flex;align-items:center;gap:14px">
      <span style="font-size:12.5px;font-weight:600;white-space:nowrap;{job.nextStyle}">{job.nextText}</span>
      <div style="display:flex;align-items:center;gap:5px;padding-left:12px;border-left:1px solid var(--hairline)">
        <span aria-hidden="true" style="font-size:11px;color:var(--faint);margin-right:1px">Remind</span>
        <button
          onclick={onToggleEmail}
          aria-label={job.emailAria}
          aria-pressed={job.notify.email}
          style="min-width:32px;height:28px;border-radius:7px;border:1px solid;font-size:12px;{job.emailBtnStyle}"
          ><span aria-hidden="true">✉</span></button
        >
        <button
          onclick={onToggleText}
          aria-label={job.textAria}
          aria-pressed={job.notify.text}
          style="min-width:32px;height:28px;border-radius:7px;border:1px solid;font-size:12px;{job.textBtnStyle}"
          ><span aria-hidden="true">💬</span></button
        >
      </div>
    </div>
  </div>
</div>

<style>
  .row:hover {
    border-color: var(--border-2);
    box-shadow: 0 2px 8px rgba(20, 20, 25, 0.06);
  }
  .hoverable:hover {
    background: var(--surface-2);
  }
</style>

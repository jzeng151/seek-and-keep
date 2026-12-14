<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { STATUSES, type Status } from '../types'
  import { dayAfter, local, tomorrow, when, type Preview, type PreviewPage, type PreviewTarget } from './preview.svelte'

  let { preview }: { preview: Preview } = $props()
  let dialog: HTMLDialogElement
  let heading: HTMLHeadingElement
  let stack = $state<(PreviewTarget & { scroll: number })[]>([])
  let message = $state('')
  let query = $state('')
  let filter = $state<Status | 'All'>('All')
  const target = $derived(preview.target!)
  const job = $derived(preview.jobs[target.selected])
  const task = $derived(job.task)
  const page = $derived(target.page)
  const stages = $derived(STATUSES.map(stage => ({ stage, count: preview.jobs.filter(j => j.stage === stage).length })).filter(s => s.count))
  const matches = $derived(preview.jobs.map((value, index) => ({ value, index })).filter(({ value }) =>
    (filter === 'All' || filter === value.stage) &&
    [value.company, value.role, value.location].join(' ').toLowerCase().includes(query.trim().toLowerCase())))
  const next = $derived(preview.jobs.filter(j => j.task && !j.task.done).sort((a, b) => +a.task!.due - +b.task!.due)[0])
  const titles = $derived({ index: 'Applications', listing: job.company, resume: 'Résumé', letter: 'Cover letter',
    plan: 'Schedule a follow-up', add: 'Add a job', faq: 'How Seek and Keep works' })
  const questions = [
    ['Does the demo save my changes?', 'No. The demo runs in this tab and resets on reload.'],
    ['Can I save a job before I apply?', 'Yes. Add the company, paste the job description and select Saved. Change the stage to Applied once you send your application.'],
    ['What counts as sent?', 'Every job except those marked Saved counts once. Moving a job from Applied to Interview changes its stage, not the number you’ve sent.'],
    ['How do I find an application?', 'Select a stage to see its jobs. You can also search within that list by company or job title. The totals always cover all your jobs.'],
    ['Can I use different résumés?', 'Yes. You can attach a different résumé and cover letter to each job or reuse a document you’ve already uploaded.'],
    ['Who can see my applications?', 'Your applications, documents and follow-ups are private to your account.'],
    ['Does the tracker contact employers?', 'No. A follow-up is a task on your dashboard. You send the message yourself.'],
  ]

  onMount(() => {
    const opener = document.activeElement
    dialog.showModal()
    heading.focus({ preventScroll: true })
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  })

  function close() { preview.target = null }

  async function show(dest: PreviewTarget, status = '', scroll = 0) {
    if (dest.page === 'index' && !stages.some(s => s.stage === filter)) filter = 'All'
    dialog.style.removeProperty('--list-height')
    message = status
    preview.target = dest
    await tick()
    dialog.scrollTop = scroll
    heading.focus({ preventScroll: true })
  }

  function forward(page: PreviewPage, selected = target.selected) {
    stack.push({ ...target, scroll: dialog.scrollTop })
    show({ page, selected })
  }

  function back() {
    const previous = stack.pop()
    show(previous ?? { page: 'index', selected: 0 }, '', previous?.scroll)
  }

  function resetList(status: string) {
    filter = 'All'
    query = ''
    stack = []
    show({ page: 'index', selected: 0 }, status)
  }

  function filterList(stage: Status | 'All') {
    // Avoid moving the tab under the pointer when there are fewer results.
    dialog.style.setProperty('--list-height', `${dialog.offsetHeight}px`)
    filter = stage
    message = ''
  }

  function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    if (page === 'add') {
      const company = field('company')
      const stage = STATUSES.find(s => s === field('stage'))
      if (!stage || !company) return
      preview.jobs.push({ company, role: field('role'), stage, description: field('description') })
      resetList(`${company} added to the demo.`)
    } else {
      const due = new Date(field('due'))
      const action = field('action')
      if (!action || isNaN(+due)) return
      const status = task ? 'Follow-up updated.' : `Follow-up scheduled for ${when(due)}.`
      job.task = { action, contact: field('contact'), detail: field('detail'), due, done: task?.done ?? false }
      if (stack.at(-1)?.page === 'listing') stack.pop()
      show({ page: 'listing', selected: target.selected }, status)
    }
  }
</script>

{#snippet icon(name: string)}<svg aria-hidden="true"><use href="#{name}" /></svg>{/snippet}
{#snippet row(label: string, sub: string, symbol: string, action: () => void, stage = '')}
  <button class="row" onclick={action}>
    {@render icon(symbol)}<span><b>{label}</b>{#if sub}<small>{sub}</small>{/if}</span>
    <span class="end">{#if stage}{stage}{:else}{@render icon('arrow')}{/if}</span>
  </button>
{/snippet}

<dialog id="demo" bind:this={dialog} closedby="any" aria-labelledby="dialog-title" oncancel={(e) => { e.preventDefault(); close() }}>
  <div class="dialog-head">
    <span>Seek and Keep / Demo</span>
    <button class="close" aria-label="Close demo" onclick={close}>{@render icon('x')}</button>
  </div>
  <div id="view">
    {#if page !== 'index'}
      <button class="back" onclick={back}>{@render icon('back')}{stack.length && stack.at(-1)?.page !== 'index' ? 'Back' : 'All applications'}</button>
    {/if}
    <h2 id="dialog-title" tabindex="-1" bind:this={heading}>{titles[page]}</h2>
    {#if page === 'index'}
      <div class="totals" role="group" aria-label="All tracked jobs">
        <span>{@render icon('send')}<b>{preview.sent}</b> sent</span>
        <span>{@render icon('book')}<b>{preview.saved}</b> saved for later</span>
      </div>
      <div class="filters">
        <input class="search" aria-label="Search applications by company or role" placeholder="Search" type="search"
          bind:value={query} oninput={() => filterList(filter)} />
        <button class="btn" onclick={() => forward('add')}>{@render icon('plus')}Add job</button>
      </div>
      <div class="breakdown" role="group" aria-label="Filter applications by stage">
        <button aria-controls="results" aria-pressed={filter === 'All'} onclick={() => filterList('All')}>All <b>{preview.jobs.length}</b></button>
        {#each stages as { stage, count } (stage)}
          <button aria-controls="results" aria-pressed={filter === stage} onclick={() => filterList(stage)}>{stage} <b>{count}</b></button>
        {/each}
      </div>
      <p role="status" class="alert">{message}</p>
      <span class="sr" role="status">{matches.length} {matches.length === 1 ? 'job' : 'jobs'} shown</span>
      <div id="results">
        {#each matches as { value, index } (index)}
          {@render row(value.company, value.role || value.location || '', 'save', () => forward('listing', index), value.stage)}
        {:else}<p class="sub">No matches. Try another stage or search term.</p>{/each}
      </div>
      {#if next?.task}
        <h3>Next follow-up</h3>
        {@render row(next.task.action, [next.task.contact, when(next.task.due), next.company].filter(Boolean).join(' · '), 'cal', () => forward('listing', preview.jobs.indexOf(next)))}
      {:else}<p class="sub">No upcoming follow-ups.</p>{/if}
      <div class="flex">
        <button class="reset" onclick={() => { preview.reset(); resetList('Demo reset.') }}>Reset demo</button>
        <button class="reset" onclick={() => forward('faq')}>How the app works</button>
      </div>
      <p class="demo-note">Changes last until you reload the demo.</p>
    {:else if page === 'listing'}
      {#if job.role || job.location}<p class="sub">{[job.role, job.location].filter(Boolean).join(' · ')}</p>{/if}
      <label class="stage-selector">Stage
        <select bind:value={job.stage} onchange={e => message = `Stage updated to ${e.currentTarget.value}.`}>
          {#each STATUSES as stage}<option>{stage}</option>{/each}
        </select>
      </label>
      <p role="status" class="alert">{message}</p>
      <div class="sheet"><h3>Job description</h3>
        <p class="saved-text">{job.description || (target.selected < 3 ? 'Paste the description when you add a job. You’ll be able to read it here after the posting closes.' : 'No description saved.')}</p>
      </div>
      {#if target.selected === 0}
        <h3>Documents</h3>
        {@render row('Résumé', 'How to attach a résumé', 'file', () => forward('resume'))}
        {@render row('Cover letter', 'How to attach a cover letter', 'mail', () => forward('letter'))}
      {/if}
      <h3>Follow-up</h3>
      {#if task}
        <div class="tip">
          <b>{task.action}</b>
          {#if task.contact}<p class="contact-line">{task.contact}</p>{/if}
          <p class="sub">{task.done ? 'Completed' : when(task.due)}</p>
          {#if task.detail}<p class="conversation">{task.detail}</p>{/if}
          <div class="foot">
            <button class="btn" class:secondary={task.done} onclick={() => {
              if (!task) return
              task.done = !task.done
              message = task.done ? 'Follow-up completed.' : 'Follow-up restored.'
            }}>{#if task.done}Undo{:else}{@render icon('check')}Mark done{/if}</button>
            {#if !task.done}
              <button class="btn secondary" onclick={() => {
                if (!task) return
                task.due = dayAfter(task.due)
                message = `Moved to ${when(task.due)}.`
              }}>One day later</button>
            {/if}
            <button class="btn secondary" onclick={() => forward('plan')}>Edit</button>
          </div>
        </div>
      {:else}
        <div class="foot"><button class="btn secondary" onclick={() => forward('plan')}>{@render icon('cal')}Schedule a follow-up</button></div>
      {/if}
    {:else if page === 'letter' || page === 'resume'}
      <p class="sub">You can attach files in the app. Uploads aren’t available in this demo.</p>
      <article class="sheet">
        {#if page === 'resume'}
          <p>Add your résumé in Documents. In your list of applications, choose <b>Attach résumé</b> next to the job and select the version you used.</p>
          <h3>Reusing a résumé</h3><p>You can attach the same file to other jobs without uploading it again.</p>
        {:else}
          <p>Add your cover letter in Documents. In your list of applications, choose <b>Attach cover</b> next to the job and select the letter you sent.</p>
          <h3>File types</h3><p>You can upload a PDF or DOCX file up to 5 MB.</p>
        {/if}
      </article>
      <div class="foot">
        <button class="btn" onclick={() => stack.at(-1)?.page === 'listing' ? back() : forward('listing')}>{@render icon('save')}View application</button>
        <button class="btn secondary" onclick={() => show({ ...target, page: page === 'resume' ? 'letter' : 'resume' })}>{page === 'resume' ? 'Cover letter' : 'Résumé'}</button>
      </div>
    {:else if page === 'plan' || page === 'add'}
      <p class="sub">{page === 'plan' ? [job.company, job.role].filter(Boolean).join(' · ') : 'Only the company name is required. Changes in this demo last until you reload.'}</p>
      <form class="controls" id={page === 'plan' ? 'schedule' : 'add'} onsubmit={save}>
        {#if page === 'plan'}
          <label>Action<input name="action" required maxlength="80" pattern=".*\S.*" value={task?.action || 'Follow up'} /></label>
          <label>Contact (optional)<input name="contact" autocomplete="off" maxlength="100" placeholder="Who are you following up with?" value={task?.contact || ''} /></label>
          <label>When<input name="due" required type="datetime-local" min={task ? undefined : local(new Date())} value={local(task?.due ?? tomorrow())} /></label>
          <label>Conversation note (optional)<textarea name="detail" rows="3" maxlength="2000" placeholder="What did you talk about?" value={task?.detail || ''}></textarea></label>
          <p class="sub">This note is for you. Nothing gets sent to the employer.</p>
        {:else}
          <label>Company<input name="company" required maxlength="80" pattern=".*\S.*" placeholder="Company name" /></label>
          <label>Role<input name="role" maxlength="90" placeholder="Job title" /></label>
          <label>Stage<select name="stage">{#each STATUSES as stage}<option>{stage}</option>{/each}</select></label>
          <label>Job description<textarea name="description" maxlength="4000" placeholder="Paste the job description here."></textarea></label>
        {/if}
        <div class="foot">
          <button class="btn" type="submit">{page === 'add' ? 'Add job' : task ? 'Save follow-up' : 'Schedule'}</button>
          <button class="btn secondary" type="button" onclick={() => stack.length ? back() : close()}>Cancel</button>
        </div>
      </form>
    {:else}
      <p>Use the tracker to record where you applied and update each job as you hear back.</p>
      {#each questions as [question, answer]}<details><summary>{question}</summary><p>{answer}</p></details>{/each}
      <div class="foot"><button class="btn" onclick={() => resetList('')}>View applications</button></div>
    {/if}
  </div>
</dialog>

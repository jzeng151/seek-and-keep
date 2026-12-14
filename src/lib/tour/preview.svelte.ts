import type { Status } from '../types'

export type PreviewPage = 'index' | 'listing' | 'resume' | 'letter' | 'plan' | 'add' | 'faq'
export interface PreviewTarget { page: PreviewPage; selected: number }

interface Task {
  action: string
  contact: string
  detail: string
  due: Date
  done: boolean
}
export interface Example {
  company: string
  role?: string
  location?: string
  description?: string
  stage: Status
  task?: Task
}

export function dayAfter(date: Date) {
  const result = new Date(date)
  result.setDate(date.getDate() + 1)
  return result
}

export function tomorrow() {
  const date = dayAfter(new Date())
  date.setHours(10, 0, 0, 0)
  return date
}

export function local(date: Date) {
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function when(date: Date) {
  const day = local(date).slice(0, 10)
  const label = day === local(new Date()).slice(0, 10) ? 'Today'
    : day === local(tomorrow()).slice(0, 10) ? 'Tomorrow'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return `${label} at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}

function examples(): Example[] {
  return [
    { company: 'Application 1', stage: 'Applied', task: { action: 'Follow up', due: tomorrow(), done: false, contact: '', detail: '' } },
    { company: 'Application 2', stage: 'Interview' },
    { company: 'Application 3', stage: 'Saved' },
  ]
}

// One instance per signed-out visit. No session, local storage or dashboard writes.
export class Preview {
  jobs = $state(examples())
  saved = $derived(this.jobs.filter(job => job.stage === 'Saved').length)
  sent = $derived(this.jobs.length - this.saved)
  target = $state<PreviewTarget | null>(null)

  open(page: PreviewPage, selected = 0) {
    this.target = { page, selected }
  }

  reset() {
    this.jobs = examples()
    this.open('index')
  }
}

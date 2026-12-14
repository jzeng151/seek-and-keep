import { STATUSES } from '../types'
import type { Job, Status } from '../types'

export interface Stats {
  total: number
  sent: number
  saved: number
  applied: number
  interviewing: number
  offers: number
  due: number
  closed: number
}

export interface Tab {
  label: string
  value: string
  count: number
}

const count = (jobs: Job[], status: Status) => jobs.filter((j) => j.status === status).length

/** Only Saved jobs have not yet been sent. Moving between later stages never double-counts a job. */
export function computeStats(jobs: Job[], followUpsCount: number): Stats {
  const saved = count(jobs, 'Saved')
  return {
    total: jobs.length,
    sent: jobs.length - saved,
    saved,
    applied: count(jobs, 'Applied'),
    interviewing: count(jobs, 'Interview') + count(jobs, 'Phone screen'),
    offers: count(jobs, 'Offer') + count(jobs, 'Accepted'),
    due: followUpsCount,
    closed: count(jobs, 'Rejected') + count(jobs, 'Ghosted'),
  }
}

/** Filter tabs with live counts (Offer count is Offer-only, unlike the Offers stat tile). */
export function buildTabs(jobs: Job[]): Tab[] {
  return [
    { label: 'All', value: 'all', count: jobs.length },
    ...STATUSES.map((label) => ({ label, value: label.toLowerCase(), count: count(jobs, label) })),
  ]
}

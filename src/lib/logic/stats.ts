import type { Job, Status } from '../types'

export interface Stats {
  total: number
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

/** The six stat tiles, ported from renderVals(). Interviewing/Offers/Closed combine statuses. */
export function computeStats(jobs: Job[], followUpsCount: number): Stats {
  return {
    total: jobs.length,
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
    { label: 'Applied', value: 'applied', count: count(jobs, 'Applied') },
    { label: 'Phone screen', value: 'phone screen', count: count(jobs, 'Phone screen') },
    { label: 'Interview', value: 'interview', count: count(jobs, 'Interview') },
    { label: 'Offer', value: 'offer', count: count(jobs, 'Offer') },
  ]
}

import { describe, it, expect } from 'vitest'
import { buildTabs, computeStats } from '../../src/lib/logic/stats'
import { jobs } from '../fixtures'

describe('computeStats', () => {
  it('counts totals and combines statuses into tiles', () => {
    // jobs fixture: Offer, Saved, Interview, Interview, Applied, Phone screen, Applied, Ghosted
    const s = computeStats(jobs, 4)
    expect(s.total).toBe(8)
    expect(s.sent).toBe(7)
    expect(s.saved).toBe(1)
    expect(s.applied).toBe(2)
    expect(s.interviewing).toBe(3) // 2 Interview + 1 Phone screen
    expect(s.offers).toBe(1) // 1 Offer + 0 Accepted
    expect(s.due).toBe(4) // follow-up count passed in
    expect(s.closed).toBe(1) // 0 Rejected + 1 Ghosted
  })
})

describe('buildTabs', () => {
  it('builds tabs with per-status counts (Offer tile excludes Accepted)', () => {
    const tabs = buildTabs(jobs)
    expect(tabs.map((t) => t.value)).toEqual([
      'all', 'saved', 'applied', 'phone screen', 'interview', 'offer', 'accepted', 'rejected', 'ghosted',
    ])
    const byValue = Object.fromEntries(tabs.map((t) => [t.value, t.count]))
    expect(byValue.all).toBe(8)
    expect(byValue.applied).toBe(2)
    expect(byValue['phone screen']).toBe(1)
    expect(byValue.interview).toBe(2)
    expect(byValue.offer).toBe(1)
  })
})

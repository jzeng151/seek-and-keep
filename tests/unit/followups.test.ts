import { describe, it, expect } from 'vitest'
import { decorateFollowUp, sortFollowUps } from '../../src/lib/logic/followups'
import type { FollowUp } from '../../src/lib/types'
import { NOW } from '../fixtures'

const f1: FollowUp = {
  id: 'f1', jobId: 'j2', action: 'Email Sarah Chen', detail: 'Thank-you note after onsite',
  channel: 'email', dueAt: '2026-07-08T15:00:00Z', timing: 'sameday',
}
const f2: FollowUp = {
  id: 'f2', jobId: 'j1', action: 'Text Maya Lin', detail: 'Confirm interview slot',
  channel: 'text', dueAt: '2026-07-09T10:00:00Z', timing: '1day',
}

describe('decorateFollowUp', () => {
  it('joins the job and derives channel + timing display', () => {
    const d = decorateFollowUp(f1, { company: 'Figma', role: 'Sr. PD' }, NOW, false)
    expect(d.company).toBe('Figma')
    expect(d.bucket).toBe('today')
    expect(d.channelIcon).toBe('✉')
    expect(d.primaryLabel).toBe('Mark done')
    expect(d.whenText).toBe('Today · 3:00 PM')
    expect(d.heroWhen).toBe('TODAY · 3:00 PM')
    expect(d.whenChipStyle).toBe('color:#B0201A')
    expect(d.aria).toBe('Email Sarah Chen · Figma · Today · 3:00 PM')
  })

  it('uses the text channel icon/label and dark chip colors', () => {
    const d = decorateFollowUp(f2, { company: 'Stripe', role: 'PD' }, NOW, true)
    expect(d.channelIcon).toBe('💬')
    expect(d.primaryLabel).toBe('Mark done')
    expect(d.bucket).toBe('soon')
    expect(d.whenChipStyle).toBe('color:#E5B057')
  })

  it('marks older follow-ups as overdue, not today', () => {
    const d = decorateFollowUp(f1, undefined, '2026-07-10T10:00:00Z', false)
    expect(d.whenText).toBe('Overdue · Jul 8 · 3:00 PM')
    expect(d.whenShort).toBe('Overdue')
  })

  it('degrades gracefully when the job is missing', () => {
    const d = decorateFollowUp(f1, undefined, NOW, false)
    expect(d.company).toBe('')
  })
})

describe('sortFollowUps', () => {
  it('orders by due date ascending (hero first)', () => {
    const sorted = sortFollowUps([f2, f1])
    expect(sorted.map((f) => f.id)).toEqual(['f1', 'f2'])
  })
})

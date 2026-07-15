import { describe, it, expect } from 'vitest'
import {
  bucketFor,
  dayDiff,
  formatHeroWhen,
  formatMonthDay,
  formatTime,
  formatUpdated,
  formatWhenShort,
  formatWhenText,
} from '../../src/lib/logic/dates'
import { NOW } from '../fixtures'

describe('dayDiff / bucketFor', () => {
  it('buckets the seeded follow-ups as today/soon/soon/later', () => {
    expect(bucketFor('2026-07-08T15:00:00Z', NOW)).toBe('today') // f1
    expect(bucketFor('2026-07-09T10:00:00Z', NOW)).toBe('soon') // f2 (+1)
    expect(bucketFor('2026-07-10T09:00:00Z', NOW)).toBe('soon') // f3 (+2)
    expect(bucketFor('2026-07-12T09:00:00Z', NOW)).toBe('later') // f4 (+4)
  })

  it('treats overdue as today', () => {
    expect(dayDiff('2026-07-06T09:00:00Z', NOW)).toBe(-2)
    expect(bucketFor('2026-07-06T09:00:00Z', NOW)).toBe('today')
  })

  it('is boundary-correct at exactly +2 and +3 days', () => {
    expect(bucketFor('2026-07-10T23:59:00Z', NOW)).toBe('soon')
    expect(bucketFor('2026-07-11T00:00:00Z', NOW)).toBe('later')
  })
})

describe('time / date formatting (UTC)', () => {
  it('formats 12h times with padded minutes', () => {
    expect(formatTime('2026-07-08T15:00:00Z')).toBe('3:00 PM')
    expect(formatTime('2026-07-05T11:02:00Z')).toBe('11:02 AM')
    expect(formatTime('2026-07-06T16:20:00Z')).toBe('4:20 PM')
    expect(formatTime('2026-07-02T00:00:00Z')).toBe('12:00 AM')
    expect(formatTime('2026-07-02T12:00:00Z')).toBe('12:00 PM')
  })

  it('formats month/day and updated line', () => {
    expect(formatMonthDay('2026-07-12T09:00:00Z')).toBe('Jul 12')
    expect(formatUpdated('2026-07-05T11:02:00Z')).toBe('Jul 5 · 11:02 AM')
    expect(formatUpdated('2026-06-28T09:15:00Z')).toBe('Jun 28 · 9:15 AM')
  })
})

describe('follow-up when labels', () => {
  it('produces Today / Tomorrow / weekday / date labels', () => {
    expect(formatWhenText('2026-07-08T15:00:00Z', NOW)).toBe('Today · 3:00 PM')
    expect(formatWhenText('2026-07-09T10:00:00Z', NOW)).toBe('Tomorrow · 10:00 AM')
    expect(formatWhenText('2026-07-10T09:00:00Z', NOW)).toBe('Fri · 9:00 AM')
    expect(formatWhenText('2026-07-12T09:00:00Z', NOW)).toBe('Jul 12 · 9:00 AM')
  })

  it('short labels for chips', () => {
    expect(formatWhenShort('2026-07-08T15:00:00Z', NOW)).toBe('Today')
    expect(formatWhenShort('2026-07-09T10:00:00Z', NOW)).toBe('Tomorrow')
    expect(formatWhenShort('2026-07-10T09:00:00Z', NOW)).toBe('Fri')
    expect(formatWhenShort('2026-07-12T09:00:00Z', NOW)).toBe('Jul 12')
  })

  it('hero label is uppercase', () => {
    expect(formatHeroWhen('2026-07-08T15:00:00Z', NOW)).toBe('TODAY · 3:00 PM')
  })
})

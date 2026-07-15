import { describe, it, expect } from 'vitest'
import { STATUS, statusStyle } from '../../src/lib/logic/status'
import { STATUSES } from '../../src/lib/types'

describe('statusStyle', () => {
  it('has a palette entry for every status', () => {
    for (const s of STATUSES) expect(STATUS[s]).toBeDefined()
  })

  it('uses light colors in light mode, dark colors in dark mode', () => {
    expect(statusStyle('Offer', false)).toBe('color:#137038;background:#DFF2E6')
    expect(statusStyle('Offer', true)).toBe('color:#6ED493;background:#123320')
    expect(statusStyle('Applied', false)).toBe('color:#8A6410;background:#FBF1DC')
  })
})

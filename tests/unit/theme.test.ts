import { describe, it, expect } from 'vitest'
import { computeTheme, hexLum, themeVars, DARK_PALETTE } from '../../src/lib/logic/theme'

describe('hexLum', () => {
  it('ranks black < brand blue < white', () => {
    expect(hexLum('#000000')).toBeCloseTo(0)
    expect(hexLum('#ffffff')).toBeCloseTo(1)
    expect(hexLum('#1F53DE')).toBeGreaterThan(0)
    expect(hexLum('#1F53DE')).toBeLessThan(0.6)
  })
})

describe('computeTheme', () => {
  it('white ink on the dark brand accent', () => {
    const t = computeTheme('#1F53DE', false)
    expect(t.accent).toBe('#1F53DE')
    expect(t.ink).toBe('#ffffff')
  })

  it('black ink on a light accent', () => {
    expect(computeTheme('#EDEDEB', false).ink).toBe('#17171A')
  })

  it('lifts a very dark accent in dark mode so it stays visible', () => {
    const t = computeTheme('#17171A', true)
    expect(t.accent).toBe('#EDEDEB')
    expect(t.ink).toBe('#17171A')
  })

  it('keeps a bright accent unchanged in dark mode', () => {
    expect(computeTheme('#1F53DE', true).accent).toBe('#1F53DE')
  })
})

describe('themeVars', () => {
  it('omits the dark palette in light mode', () => {
    const v = themeVars({ accent: '#1F53DE', ink: '#ffffff', dark: false })
    expect(v).toBe('--accent:#1F53DE;--accent-ink:#ffffff')
  })

  it('prepends the dark palette in dark mode', () => {
    const v = themeVars({ accent: '#1F53DE', ink: '#ffffff', dark: true })
    expect(v.startsWith(DARK_PALETTE)).toBe(true)
    expect(v).toContain('--accent:#1F53DE;--accent-ink:#ffffff')
  })
})

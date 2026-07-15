import { describe, it, expect } from 'vitest'
import { companyInitials, decorateJob, filterJobs, initials, jdFor } from '../../src/lib/logic/jobs'
import { computeTheme } from '../../src/lib/logic/theme'
import { airtable, figma, jobs, templates } from '../fixtures'

const light = { templates, theme: computeTheme('#1F53DE', false), config: { density: 'comfortable' as const, showSalary: true } }

describe('initials helpers', () => {
  it('takes first letters of first two words', () => {
    expect(initials('Sarah Chen')).toBe('SC')
    expect(initials('Cher')).toBe('C')
    expect(initials('')).toBe('')
  })
  it('company monogram is two uppercase letters', () => {
    expect(companyInitials('Figma')).toBe('FI')
    expect(companyInitials('Airtable')).toBe('AI')
  })
})

describe('filterJobs', () => {
  it('all + empty query returns everything', () => {
    expect(filterJobs(jobs, '', 'all')).toHaveLength(8)
  })
  it('filters by status tab (lowercased)', () => {
    expect(filterJobs(jobs, '', 'interview').every((j) => j.status === 'Interview')).toBe(true)
    expect(filterJobs(jobs, '', 'phone screen')).toHaveLength(1)
  })
  it('searches company, role, and location case-insensitively', () => {
    expect(filterJobs(jobs, 'figma', 'all')).toHaveLength(1)
    expect(filterJobs(jobs, 'engineer', 'all')).toHaveLength(2)
    expect(filterJobs(jobs, 'remote', 'all').length).toBeGreaterThan(0)
    expect(filterJobs(jobs, 'nonsense', 'all')).toHaveLength(0)
  })
  it('combines tab + query', () => {
    expect(filterJobs(jobs, 'linear', 'applied')).toHaveLength(1)
    expect(filterJobs(jobs, 'linear', 'interview')).toHaveLength(0)
  })
})

describe('decorateJob', () => {
  it('builds meta, status badge, contacts and doc chips (attached)', () => {
    const d = decorateJob(figma, light)
    expect(d.initials).toBe('FI')
    expect(d.metaLine).toBe('$170–200k   ·   Hybrid · SF   ·   Updated Jul 5 · 11:02 AM')
    expect(d.statusStyle).toBe('color:#137038;background:#DFF2E6')
    expect(d.hasContacts).toBe(true)
    expect(d.contactsLabel).toBe('Sarah Chen  +2')
    expect(d.contactsAvatars).toHaveLength(3)
    expect(d.contactsAvatars[0]).toEqual({ initials: 'SC', color: '#6C5FBF' })
    expect(d.mailto).toBe('mailto:sarah@figma.com')
    expect(d.resumeChipLabel).toBe('Résumé · Design Systems Focus')
    expect(d.coverChipLabel).toBe('Attach cover')
    expect(d.nextText).toBe('Email today · 3:00 PM')
    expect(d.emailBtnStyle).toContain('var(--accent)')
    expect(d.textBtnStyle).toContain('var(--faint)')
  })

  it('handles the empty job (no contacts, no docs, no follow-up)', () => {
    const d = decorateJob(airtable, light)
    expect(d.contactsLabel).toBe('No contacts yet')
    expect(d.hasContacts).toBe(false)
    expect(d.mailto).toBe('#')
    expect(d.resumeChipLabel).toBe('Attach résumé')
    expect(d.nextText).toBe('No follow-up scheduled')
    expect(d.nextStyle).toBe('color:var(--faint)')
  })

  it('hides salary and compacts padding per config', () => {
    const d = decorateJob(figma, {
      ...light,
      config: { density: 'compact', showSalary: false },
    })
    expect(d.metaLine).not.toContain('$170')
    expect(d.rowPad).toBe('11px 15px')
  })

  it('uses dark status/doc colors in dark mode', () => {
    const d = decorateJob(figma, { ...light, theme: computeTheme('#1F53DE', true) })
    expect(d.statusStyle).toBe('color:#6ED493;background:#123320')
    expect(d.resumeChipStyle).toContain('#241C3A')
  })
})

describe('jdFor', () => {
  it('returns the stored JD when present', () => {
    expect(jdFor({ ...figma, jd: 'custom jd' })).toBe('custom jd')
  })
  it('falls back to a generated JD mentioning company, role, salary, location', () => {
    const jd = jdFor(figma)
    expect(jd).toContain('Figma is hiring a Sr. Product Designer')
    expect(jd).toContain('$170–200k · Hybrid · SF')
  })
})

import { describe, expect, it } from 'vitest'
import { matchReasons, parseExperiences } from '../../src/lib/logic/experience'

describe('job-specific suggestions', () => {
  it('explains whole-word and phrase matches, ignoring filler and partial words', () => {
    const bullet = { id: 'a', text: 'Prepared reports for the team with care.', tags: 'customer service, sales' }
    expect(matchReasons(bullet, 'Customer service with Salesforce and weekly reports for the team'))
      .toEqual(['customer service', 'reports'])
    expect(matchReasons(bullet, null)).toEqual([])
  })
})

it('keeps headings, dates and wrapped bullet lines together without adding the contact header', () => {
  const entries = parseExperiences(`Sam Lee\nsam@example.com\nWORK EXPERIENCE\nCashier\nMarket · 2019–2022\n• Helped shoppers\nwith returns.\n- Closed registers.\nProjects\nNeighborhood pantry\n• Organized pickups.`)
  expect(entries.map(e => [e.title, e.details, e.bullets.map(b => b.text)])).toEqual([
    ['Cashier', 'Market · 2019–2022', ['Helped shoppers with returns.', 'Closed registers.']],
    ['Neighborhood pantry', '', ['Organized pickups.']],
  ])
})

it('reads loose PDF bullet markers and preserves a final wrapped line starting with a name', () => {
  const entries = parseExperiences('Work experience\nCoordinator\n•\nOrganized training.\n• Scheduled visits in\nNew York.')
  expect(entries[0].bullets.map(b => b.text)).toEqual(['Organized training.', 'Scheduled visits in New York.'])
})

it('keeps wrapped numeric outcomes with the right accomplishment', () => {
  const entries = parseExperiences('Manager\n• Raised revenue by\n$50,000\n• Reduced costs by\n30%')
  expect(entries[0].bullets.map(b => b.text)).toEqual(['Raised revenue by $50,000', 'Reduced costs by 30%'])
})

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import ApplicationsList from '../../src/lib/components/ApplicationsList.svelte'
import { decorateJob } from '../../src/lib/logic/jobs'
import { computeTheme } from '../../src/lib/logic/theme'
import { buildTabs } from '../../src/lib/logic/stats'
import { figma, airtable, jobs, documents } from '../fixtures'

const deps = { documents, theme: computeTheme('#1F53DE', false), config: { density: 'comfortable' as const, showSalary: true } }
const decorated = [decorateJob(figma, deps), decorateJob(airtable, deps)]

function setup(props = {}) {
  const handlers = { onStatus: vi.fn(), onSelectFilter: vi.fn(), onViewJD: vi.fn(), onTailor: vi.fn(), onAttach: vi.fn(), onToggleEmail: vi.fn(), onToggleText: vi.fn() }
  render(ApplicationsList, {
    props: { jobs: decorated, tabs: buildTabs(jobs), filter: 'all', noResults: false, ...handlers, ...props },
  })
  return handlers
}

describe('ApplicationsList', () => {
  it('renders a row for each job under the Applications heading', () => {
    setup()
    expect(screen.getByRole('heading', { name: 'Applications' })).toBeInTheDocument()
    expect(screen.getByText('Figma · Sr. Product Designer')).toBeInTheDocument()
    expect(screen.getByText('Airtable · Sr. Product Designer')).toBeInTheDocument()
  })

  it('shows the empty message when there are no results', () => {
    setup({ jobs: [], noResults: true })
    expect(screen.getByText('No applications match your search.')).toBeInTheDocument()
  })

  it('forwards the selected filter value from the tabs', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('tab', { name: /Offer/ }))
    expect(h.onSelectFilter).toHaveBeenCalledWith('offer')
  })

  it('forwards View JD with the job id', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: /View job description for Figma/ }))
    expect(h.onViewJD).toHaveBeenCalledWith('j2')
  })
})

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import StatsRow from '../../src/lib/components/StatsRow.svelte'
import { computeStats } from '../../src/lib/logic/stats'
import { jobs } from '../fixtures'

describe('StatsRow', () => {
  it('renders each tile with its computed number and label', () => {
    render(StatsRow, { props: { stats: computeStats(jobs, 4) } })
    const total = screen.getByText('Total applications').closest('[role="listitem"]')!
    expect(total).toHaveTextContent('8')
    expect(screen.getByText('Applications sent').closest('[role="listitem"]')).toHaveTextContent('7')
    expect(screen.getByText('Saved for later').closest('[role="listitem"]')).toHaveTextContent('1')
    const due = screen.getByText('Follow-ups scheduled').closest('[role="listitem"]')!
    expect(due).toHaveTextContent('4')
    expect(screen.getByText('Interviewing').closest('[role="listitem"]')!).toHaveTextContent('3')
    expect(screen.getByText('Rejected / ghosted').closest('[role="listitem"]')!).toHaveTextContent('1')
  })
})

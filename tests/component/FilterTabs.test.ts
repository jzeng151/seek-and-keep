import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import FilterTabs from '../../src/lib/components/FilterTabs.svelte'
import { buildTabs } from '../../src/lib/logic/stats'
import { jobs } from '../fixtures'

describe('FilterTabs', () => {
  it('renders all tabs with counts and marks the active one', () => {
    render(FilterTabs, { props: { tabs: buildTabs(jobs), filter: 'interview', onSelect: vi.fn() } })
    expect(screen.getByRole('tab', { name: /All/ })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: /Interview/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('fires onSelect with the tab value', async () => {
    const onSelect = vi.fn()
    render(FilterTabs, { props: { tabs: buildTabs(jobs), filter: 'all', onSelect } })
    await fireEvent.click(screen.getByRole('tab', { name: /Offer/ }))
    expect(onSelect).toHaveBeenCalledWith('offer')
  })
})

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import TopBar from '../../src/lib/components/TopBar.svelte'

function setup(props = {}) {
  const handlers = {
    onQuery: vi.fn(), onOpenTemplates: vi.fn(), onOpenAddJob: vi.fn(), onToggleDark: vi.fn(),
  }
  render(TopBar, { props: { query: '', templateCount: 7, dark: false, ...handlers, ...props } })
  return handlers
}

describe('TopBar', () => {
  it('shows the template count and brand', () => {
    setup()
    expect(screen.getByText('Track')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
  })

  it('emits query input', async () => {
    const h = setup()
    await fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'stripe' } })
    expect(h.onQuery).toHaveBeenCalledWith('stripe')
  })

  it('opens add-job and templates, toggles dark', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: '+ Add job' }))
    expect(h.onOpenAddJob).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByRole('button', { name: /Templates/ }))
    expect(h.onOpenTemplates).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(h.onToggleDark).toHaveBeenCalledOnce()
  })
})

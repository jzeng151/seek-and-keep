import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import TopBar from '../../src/lib/components/TopBar.svelte'

function setup(props = {}) {
  const handlers = {
    onQuery: vi.fn(), onOpenDocuments: vi.fn(), onOpenAddJob: vi.fn(), onToggleDark: vi.fn(), onSignOut: vi.fn(),
  }
  render(TopBar, { props: { query: '', documentCount: 7, dark: false, userEmail: 'demo@local.test', ...handlers, ...props } })
  return handlers
}

describe('TopBar', () => {
  it('shows the document count and brand', () => {
    setup()
    expect(screen.getByText('Track')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
  })

  it('emits query input', async () => {
    const h = setup()
    await fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'stripe' } })
    expect(h.onQuery).toHaveBeenCalledWith('stripe')
  })

  it('opens add-job and documents, toggles dark', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: '+ Add job' }))
    expect(h.onOpenAddJob).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByRole('button', { name: /Documents/ }))
    expect(h.onOpenDocuments).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(h.onToggleDark).toHaveBeenCalledOnce()
  })

  it('shows the signed-in user initial and signs out', async () => {
    const h = setup()
    expect(screen.getByLabelText('Signed in as demo@local.test')).toHaveTextContent('D')
    await fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(h.onSignOut).toHaveBeenCalledOnce()
  })
})

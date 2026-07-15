import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import JdModal from '../../src/lib/components/modals/JdModal.svelte'
import { decorateJob } from '../../src/lib/logic/jobs'
import { computeTheme } from '../../src/lib/logic/theme'
import { figma, templates } from '../fixtures'

const job = decorateJob(figma, { templates, theme: computeTheme('#1F53DE', false), config: { density: 'comfortable', showSalary: true } })

function setup(props = {}) {
  const handlers = { onClose: vi.fn(), onAttach: vi.fn() }
  render(JdModal, { props: { job, ...handlers, ...props } })
  return handlers
}

describe('JdModal', () => {
  it('renders the job description inside a labelled dialog', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'Job description' })).toBeInTheDocument()
    expect(screen.getByText('Sr. Product Designer')).toBeInTheDocument()
    expect(screen.getByText('Offer')).toBeInTheDocument()
    expect(screen.getByText(/About the role/)).toBeInTheDocument()
  })

  it('opens the attach flow and closes', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: /Attach documents/ }))
    expect(h.onAttach).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByRole('button', { name: 'Close job description' }))
    expect(h.onClose).toHaveBeenCalledOnce()
  })

  it('closes on Escape', async () => {
    const h = setup()
    await fireEvent.keyDown(window, { key: 'Escape' })
    expect(h.onClose).toHaveBeenCalledOnce()
  })
})

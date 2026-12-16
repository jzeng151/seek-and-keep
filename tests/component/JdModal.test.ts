import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import JdModal from '../../src/lib/components/modals/JdModal.svelte'
import { decorateJob } from '../../src/lib/logic/jobs'
import { computeTheme } from '../../src/lib/logic/theme'
import { figma, documents } from '../fixtures'

const job = decorateJob(figma, { documents, theme: computeTheme('#1F53DE', false), config: { density: 'comfortable', showSalary: true } })

function setup(props = {}) {
  const handlers = { onClose: vi.fn(), onAttach: vi.fn(), onTailor: vi.fn(), onView: vi.fn(), onSaveJd: vi.fn() }
  render(JdModal, { props: { job, ...handlers, ...props } })
  return handlers
}

describe('JdModal', () => {
  it('renders the job description inside a labelled dialog', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'Job description' })).toBeInTheDocument()
    expect(screen.getByText('Sr. Product Designer')).toBeInTheDocument()
    expect(screen.getByText('Offer')).toBeInTheDocument()
    expect(screen.getByText('No job description saved yet.')).toBeInTheDocument()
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
    await fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(h.onClose).toHaveBeenCalledOnce()
  })

  it('shows a View link for an attached résumé file and calls onView with its path', async () => {
    const h = setup()
    // figma uses résumé r3, which has file r3.pdf
    await fireEvent.click(screen.getByRole('button', { name: 'View résumé file' }))
    expect(h.onView).toHaveBeenCalledWith('r3.pdf', 'design-systems.pdf')
  })

  it('edits an empty JD from blank and saves the text', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Edit description' }))
    const box = screen.getByRole('textbox', { name: 'Job description' }) as HTMLTextAreaElement
    // starts blank because the job has no stored JD
    expect(box.value).toBe('')
    await fireEvent.input(box, { target: { value: 'Real JD text' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(h.onSaveJd).toHaveBeenCalledWith('Real JD text')
  })

  it('cancels editing without saving', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Edit description' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(h.onSaveJd).not.toHaveBeenCalled()
    expect(screen.getByText('No job description saved yet.')).toBeInTheDocument()
  })

  it('keeps the draft editable on a failed save and shows the error inside the dialog', async () => {
    setup({ error: 'Unable to save', onSaveJd: async () => false })
    await fireEvent.click(screen.getByRole('button', { name: 'Edit description' }))
    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'My draft' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to save')
    expect(screen.getByRole('textbox')).toHaveValue('My draft')
  })
})

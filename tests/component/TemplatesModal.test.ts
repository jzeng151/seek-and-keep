import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import TemplatesModal from '../../src/lib/components/modals/TemplatesModal.svelte'
import type { TemplateDraft } from '../../src/lib/data/templates'

const resumes = [{ id: 'r1', name: 'Senior Product Designer', role: 'Product', uses: '3 jobs' }]
const covers = [{ id: 'c1', name: 'Fintech / Series B', role: 'Fintech', uses: '1 job' }]
const draft: TemplateDraft = { name: '', type: 'resume', role: '' }

function setup(props = {}) {
  const handlers = { onName: vi.fn(), onType: vi.fn(), onRole: vi.fn(), onAdd: vi.fn(), onRemove: vi.fn(), onClose: vi.fn() }
  render(TemplatesModal, { props: { resumes, covers, draft, ...handlers, ...props } })
  return handlers
}

describe('TemplatesModal', () => {
  it('lists résumé and cover rows with their usage', () => {
    setup()
    expect(screen.getByText('Senior Product Designer')).toBeInTheDocument()
    expect(screen.getByText('Product · used by 3 jobs')).toBeInTheDocument()
    expect(screen.getByText('Fintech / Series B')).toBeInTheDocument()
  })

  it('removes a template', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Delete résumé template Senior Product Designer' }))
    expect(h.onRemove).toHaveBeenCalledWith('r1')
  })

  it('edits the draft and adds a template', async () => {
    const h = setup()
    await fireEvent.input(screen.getByLabelText('Template name'), { target: { value: 'New PD' } })
    expect(h.onName).toHaveBeenCalledWith('New PD')
    await fireEvent.change(screen.getByLabelText('Template type'), { target: { value: 'cover' } })
    expect(h.onType).toHaveBeenCalledWith('cover')
    await fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(h.onAdd).toHaveBeenCalledOnce()
  })

  it('closes via the header button', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(h.onClose).toHaveBeenCalledOnce()
  })
})

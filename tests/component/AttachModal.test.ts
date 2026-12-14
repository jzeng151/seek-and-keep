import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import AttachModal from '../../src/lib/components/modals/AttachModal.svelte'
import type { Document } from '../../src/lib/types'

const resumes: Document[] = [
  { id: 'r1', type: 'resume', name: 'Senior Product Designer', role: 'Product', filePath: null, fileName: null },
  { id: 'r3', type: 'resume', name: 'Design Systems Focus', role: 'Systems', filePath: null, fileName: null },
]
const covers: Document[] = [{ id: 'c1', type: 'cover', name: 'Fintech / Series B', role: 'Fintech', filePath: null, fileName: null }]

function setup(props = {}) {
  const handlers = { onPick: vi.fn(), onOpenDocuments: vi.fn(), onClose: vi.fn() }
  render(AttachModal, {
    props: { company: 'Figma', role: 'Sr. PD', resumes, covers, resumeId: 'r3', coverId: null, ...handlers, ...props },
  })
  return handlers
}

describe('AttachModal', () => {
  it('announces attachment failures inside the dialog', () => {
    setup({ error: 'Attachment failed' })
    expect(screen.getByRole('alert')).toHaveTextContent('Attachment failed')
  })

  it('marks the currently-attached résumé as pressed', () => {
    setup()
    expect(screen.getByRole('button', { name: /Design Systems Focus/, pressed: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Senior Product Designer/, pressed: false })).toBeInTheDocument()
  })

  it('picks a résumé, clears it, and picks a cover', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: /Senior Product Designer/ }))
    expect(h.onPick).toHaveBeenCalledWith('resume', 'r1')
    await fireEvent.click(screen.getByRole('button', { name: 'Remove résumé' }))
    expect(h.onPick).toHaveBeenCalledWith('resume', null)
    await fireEvent.click(screen.getByRole('button', { name: /Fintech \/ Series B/ }))
    expect(h.onPick).toHaveBeenCalledWith('cover', 'c1')
  })
})

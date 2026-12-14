import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import userEvent from '@testing-library/user-event'
import DocumentsModal from '../../src/lib/components/modals/DocumentsModal.svelte'
import { MAX_BYTES } from '../../src/lib/logic/documents'
import type { DocumentDraft } from '../../src/lib/data/documents'

const resumes = [
  { id: 'r1', name: 'Senior Product Designer', role: 'Product', uses: '3 jobs', fileName: null, filePath: null },
  { id: 'r3', name: 'Design Systems Focus', role: 'Systems', uses: '1 job', fileName: 'design-systems.pdf', filePath: 'r3.pdf' },
]
const covers = [{ id: 'c1', name: 'Fintech / Series B', role: 'Fintech', uses: '1 job', fileName: null, filePath: null }]
const draft: DocumentDraft = { name: '', type: 'resume', role: '' }

function setup(props = {}) {
  const handlers = { onName: vi.fn(), onType: vi.fn(), onRole: vi.fn(), onFile: vi.fn(), onAdd: vi.fn(), onRemove: vi.fn(), onView: vi.fn(), onClose: vi.fn() }
  render(DocumentsModal, { props: { resumes, covers, draft, ...handlers, ...props } })
  return handlers
}

function fileInput() {
  return screen.getByLabelText(/Attach a file/) as HTMLInputElement
}

describe('DocumentsModal', () => {
  it('lists résumé and cover rows with their usage', () => {
    setup()
    expect(screen.getByText('Senior Product Designer')).toBeInTheDocument()
    expect(screen.getByText('Product · used by 3 jobs')).toBeInTheDocument()
    expect(screen.getByText('Fintech / Series B')).toBeInTheDocument()
  })

  it('shows a filename badge + View for a document with a file, and calls onView', async () => {
    const h = setup()
    expect(screen.getByText('design-systems.pdf')).toBeInTheDocument()
    await fireEvent.click(screen.getByRole('button', { name: 'View file for Design Systems Focus' }))
    expect(h.onView).toHaveBeenCalledWith('r3.pdf', 'design-systems.pdf')
  })

  it('removes a document', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Delete résumé Senior Product Designer' }))
    expect(h.onRemove).not.toHaveBeenCalled()
    await fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
    expect(h.onRemove).toHaveBeenCalledWith('r1')
  })

  it('adds a valid file', async () => {
    const user = userEvent.setup()
    const h = setup({ draft: { ...draft, name: 'New PD' } })
    await user.upload(fileInput(), new File(['x'], 'resume.pdf', { type: 'application/pdf' }))
    expect(h.onFile).toHaveBeenCalledWith(expect.any(File))
    await fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(h.onAdd).toHaveBeenCalledOnce()
  })

  it('shows an error for an oversize file and blocks Add', async () => {
    const user = userEvent.setup()
    const h = setup()
    const big = new File(['x'], 'big.pdf', { type: 'application/pdf' })
    Object.defineProperty(big, 'size', { value: MAX_BYTES + 1 })
    await user.upload(fileInput(), big)
    expect(screen.getByRole('alert')).toHaveTextContent(/5 MB/)
    expect(h.onFile).toHaveBeenCalledWith(null)
    await fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(h.onAdd).not.toHaveBeenCalled()
  })

  it('edits the draft and adds a document', async () => {
    const h = setup()
    await fireEvent.input(screen.getByLabelText('Document name'), { target: { value: 'New PD' } })
    expect(h.onName).toHaveBeenCalledWith('New PD')
    await fireEvent.change(screen.getByLabelText('Document type'), { target: { value: 'cover' } })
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

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import DocumentViewerModal from '../../src/lib/components/modals/DocumentViewerModal.svelte'

const URL = 'https://example.test/signed.pdf'

function setup(props = {}) {
  const onClose = vi.fn()
  render(DocumentViewerModal, { props: { url: URL, name: 'resume.pdf', onClose, ...props } })
  return { onClose }
}

describe('DocumentViewerModal', () => {
  it('renders the file in an iframe pointed at the signed url', () => {
    setup()
    expect(screen.getByTitle('resume.pdf')).toHaveAttribute('src', URL)
    expect(screen.getByRole('link', { name: /Open in new tab/ })).toHaveAttribute('href', URL)
  })

  it('closes via the header button', async () => {
    const { onClose } = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Close document viewer' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('falls back to a default title when the name is empty', () => {
    setup({ name: '' })
    expect(screen.getByTitle('Document')).toBeInTheDocument()
  })
})

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import Modal from '../../src/lib/components/Modal.svelte'

const body = createRawSnippet(() => ({ render: () => `<p>Modal body</p>` }))

function setup() {
  const onClose = vi.fn()
  render(Modal, { props: { label: 'Test dialog', width: 500, onClose, children: body } })
  return onClose
}

describe('Modal', () => {
  it('renders its children inside a labelled dialog', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'Test dialog' })).toBeInTheDocument()
    expect(screen.getByText('Modal body')).toBeInTheDocument()
  })

  it('closes on Escape', async () => {
    const onClose = setup()
    await fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('allows outside dismissal but does not close on an inside click', async () => {
    const onClose = setup()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('closedby', 'any')
    await fireEvent.click(dialog)
    expect(onClose).not.toHaveBeenCalled()
  })
})

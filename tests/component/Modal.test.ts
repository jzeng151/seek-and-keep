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
    await fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes on backdrop click but not on dialog click', async () => {
    const onClose = setup()
    await fireEvent.click(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()
    // backdrop is the dialog's parent
    await fireEvent.click(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledOnce()
  })
})

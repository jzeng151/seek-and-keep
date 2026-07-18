import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import AddJobModal from '../../src/lib/components/modals/AddJobModal.svelte'
import { STATUSES } from '../../src/lib/types'

function setup() {
  const handlers = { onField: vi.fn(), onAdd: vi.fn(), onClose: vi.fn() }
  render(AddJobModal, {
    props: {
      draft: { company: '', role: '', salary: '', location: '', status: 'Applied', jd: '' },
      statuses: STATUSES,
      ...handlers,
    },
  })
  return handlers
}

describe('AddJobModal', () => {
  it('lists every status option', () => {
    setup()
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.querySelectorAll('option')).toHaveLength(STATUSES.length)
  })

  it('emits field edits and add/cancel', async () => {
    const h = setup()
    await fireEvent.input(screen.getByPlaceholderText('Acme'), { target: { value: 'Acme' } })
    expect(h.onField).toHaveBeenCalledWith('company', 'Acme')
    await fireEvent.input(screen.getByPlaceholderText(/job description/i), { target: { value: 'JD text' } })
    expect(h.onField).toHaveBeenCalledWith('jd', 'JD text')
    await fireEvent.click(screen.getByRole('button', { name: 'Add job' }))
    expect(h.onAdd).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(h.onClose).toHaveBeenCalledOnce()
  })
})

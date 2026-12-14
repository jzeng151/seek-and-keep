import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/svelte'
import FollowUpModal from '../../src/lib/components/modals/FollowUpModal.svelte'
import { figma, NOW } from '../fixtures'

it('asks how to follow up instead of assuming email when both defaults are off', async () => {
  const onAdd = vi.fn()
  render(FollowUpModal, { props: {
    jobs: [figma], now: new Date(NOW), saving: false, error: null,
    defaults: { email: false, text: false, timing: '1day' }, onAdd, onClose: vi.fn(),
  } })
  await fireEvent.change(screen.getByLabelText('Application'), { target: { value: figma.id } })
  await fireEvent.input(screen.getByLabelText('Action'), { target: { value: 'Ask about next steps' } })
  await fireEvent.input(screen.getByLabelText('Due date and time'), { target: { value: '2026-07-11T09:00' } })
  const method = screen.getByLabelText('How will you follow up?')
  expect(method).toHaveValue('')
  await fireEvent.click(screen.getByRole('button', { name: 'Schedule' }))
  expect(onAdd).not.toHaveBeenCalled()
  await fireEvent.change(method, { target: { value: 'text' } })
  await fireEvent.click(screen.getByRole('button', { name: 'Schedule' }))
  expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ channel: 'text', jobId: figma.id, detail: '' }))
})

it('keeps a multiline conversation note with the selected follow-up and contact', async () => {
  const onAdd = vi.fn()
  render(FollowUpModal, { props: {
    jobs: [figma], now: new Date(NOW), saving: false, error: null,
    defaults: { email: true, text: false, timing: '1day' }, onAdd, onClose: vi.fn(),
  } })
  await fireEvent.change(screen.getByLabelText('Application'), { target: { value: figma.id } })
  await fireEvent.input(screen.getByLabelText('Action'), { target: { value: 'Ask about timing' } })
  await fireEvent.input(screen.getByLabelText('Contact (optional)'), { target: { value: '  Recruiting team ' } })
  await fireEvent.input(screen.getByLabelText('Due date and time'), { target: { value: '2026-07-11T09:00' } })
  const note = screen.getByLabelText('Conversation note (optional)')
  expect(note.tagName).toBe('TEXTAREA')
  await fireEvent.input(note, { target: { value: '  Discussed flexible hours.\nAsk about the shift change.  ' } })
  expect(onAdd).not.toHaveBeenCalled()
  await fireEvent.click(screen.getByRole('button', { name: 'Schedule' }))
  expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({
    jobId: figma.id, action: 'Ask about timing · Recruiting team',
    detail: 'Discussed flexible hours.\nAsk about the shift change.',
  }))
})

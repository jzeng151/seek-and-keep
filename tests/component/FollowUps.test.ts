import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/svelte'
import FollowUps from '../../src/lib/components/FollowUps.svelte'
import { decorateFollowUp } from '../../src/lib/logic/followups'
import type { FollowUp } from '../../src/lib/types'
import { NOW } from '../fixtures'

const heroRaw: FollowUp = { id: 'f1', jobId: 'j2', action: 'Email Sarah Chen', detail: 'Follow up on offer', channel: 'email', dueAt: '2026-07-08T15:00:00Z', timing: 'sameday' }
const queueRaw: FollowUp = { id: 'f2', jobId: 'j1', action: 'Text Maya Lin', detail: 'Schedule call', channel: 'text', dueAt: '2026-07-10T15:00:00Z', timing: '1day' }

const hero = decorateFollowUp(heroRaw, { company: 'Figma', role: 'Sr. Product Designer' }, NOW, false)
const queue = [decorateFollowUp(queueRaw, { company: 'Stripe', role: 'Product Designer' }, NOW, false)]

function setup(props = {}) {
  const handlers = { onDone: vi.fn(), onSnooze: vi.fn(), onOpenJob: vi.fn(), onOpenSettings: vi.fn(), onAdd: vi.fn(), onSaveNote: vi.fn(async () => true) }
  render(FollowUps, { props: { hero, queue, dueCount: 4, allCaughtUp: false, ...handlers, ...props } })
  return handlers
}

describe('FollowUps', () => {
  it('renders the hero next-up and its action', () => {
    setup()
    expect(screen.getByText(`NEXT UP · ${hero.heroWhen}`)).toBeInTheDocument()
    expect(screen.getByText('Email Sarah Chen')).toBeInTheDocument()
    expect(screen.getByText(hero.detail)).toBeVisible()
    expect(screen.getByText(hero.company)).toBeVisible()
  })

  it('wires the hero primary/snooze/view-job buttons', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Mark done' }))
    expect(h.onDone).toHaveBeenCalledWith('f1')
    await fireEvent.click(screen.getByRole('button', { name: 'Snooze 1 day' }))
    expect(h.onSnooze).toHaveBeenCalledWith('f1')
    await fireEvent.click(screen.getByRole('button', { name: 'View job' }))
    expect(h.onOpenJob).toHaveBeenCalledWith('j2')
  })

  it('reveals the details and actions of a later follow-up without changing the first', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: /Text Maya Lin Stripe Fri/, description: 'Fri · 3:00 PM' }))
    const item = within(screen.getByRole('group', { name: 'Text Maya Lin' }))
    expect(item.getByText('Schedule call')).toBeVisible()
    await fireEvent.click(item.getByRole('button', { name: 'Snooze 1 day' }))
    expect(h.onSnooze).toHaveBeenCalledWith('f2')
    await fireEvent.click(item.getByRole('button', { name: 'Mark done' }))
    expect(h.onDone).toHaveBeenCalledWith('f2')
    await fireEvent.click(item.getByRole('button', { name: 'View job' }))
    expect(h.onOpenJob).toHaveBeenCalledWith('j1')
  })

  it('edits just the selected follow-up and can discard a draft without saving', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Edit note' }))
    const note = screen.getByLabelText('Conversation note')
    expect(note).toHaveValue(hero.detail)
    await fireEvent.input(note, { target: { value: 'Unsaved topic' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText(hero.detail)).toBeVisible()
    expect(h.onSaveNote).not.toHaveBeenCalled()
    await fireEvent.click(screen.getByRole('button', { name: /Text Maya Lin Stripe Fri/ }))
    const later = within(screen.getByRole('group', { name: queue[0].action }))
    await fireEvent.click(later.getByRole('button', { name: 'Edit note' }))
    await fireEvent.input(later.getByLabelText('Conversation note'), { target: { value: '  Next round\nCheck dates  ' } })
    await fireEvent.click(later.getByRole('button', { name: 'Save note' }))
    expect(h.onSaveNote).toHaveBeenCalledWith('f2', 'Next round\nCheck dates')
    expect(h.onSaveNote).toHaveBeenCalledTimes(1)
  })

  it('keeps a new note editable after a failed save and allows a retry', async () => {
    const h = setup({ hero: { ...hero, detail: '' } })
    h.onSaveNote.mockResolvedValueOnce(false)
    await fireEvent.click(screen.getByRole('button', { name: 'Add note' }))
    await fireEvent.input(screen.getByLabelText('Conversation note'), { target: { value: 'Discuss hours' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Save note' }))
    expect(screen.getByLabelText('Conversation note')).toHaveValue('Discuss hours')
    await fireEvent.click(screen.getByRole('button', { name: 'Save note' }))
    expect(h.onSaveNote).toHaveBeenCalledTimes(2)
    expect(screen.queryByLabelText('Conversation note')).toBeNull()
  })

  it('opens scheduling even with no existing follow-ups', async () => {
    const h = setup({ hero: null, queue: [], allCaughtUp: true })
    await fireEvent.click(screen.getByRole('button', { name: 'Add follow-up' }))
    expect(h.onAdd).toHaveBeenCalledOnce()
  })

  it('opens settings from the header link', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: /Notification settings/ }))
    expect(h.onOpenSettings).toHaveBeenCalledOnce()
  })

  it('shows the all-caught-up banner when nothing is due', () => {
    setup({ hero: null, queue: [], allCaughtUp: true })
    expect(screen.getByText(/All caught up/)).toBeInTheDocument()
  })
})

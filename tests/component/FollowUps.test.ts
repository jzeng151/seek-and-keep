import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import FollowUps from '../../src/lib/components/FollowUps.svelte'
import { decorateFollowUp } from '../../src/lib/logic/followups'
import type { FollowUp } from '../../src/lib/types'
import { NOW } from '../fixtures'

const heroRaw: FollowUp = { id: 'f1', jobId: 'j2', action: 'Email Sarah Chen', detail: 'Follow up on offer', channel: 'email', dueAt: '2026-07-08T15:00:00Z', timing: 'sameday' }
const queueRaw: FollowUp = { id: 'f2', jobId: 'j1', action: 'Text Maya Lin', detail: 'Schedule call', channel: 'text', dueAt: '2026-07-10T15:00:00Z', timing: '1day' }

const hero = decorateFollowUp(heroRaw, { company: 'Figma', role: 'Sr. Product Designer' }, NOW, false)
const queue = [decorateFollowUp(queueRaw, { company: 'Stripe', role: 'Product Designer' }, NOW, false)]

function setup(props = {}) {
  const handlers = { onDone: vi.fn(), onSnooze: vi.fn(), onOpenJob: vi.fn(), onOpenSettings: vi.fn() }
  render(FollowUps, { props: { hero, queue, dueCount: 4, allCaughtUp: false, ...handlers, ...props } })
  return handlers
}

describe('FollowUps', () => {
  it('renders the hero next-up and its action', () => {
    setup()
    expect(screen.getByText(`NEXT UP · ${hero.heroWhen}`)).toBeInTheDocument()
    expect(screen.getByText('Email Sarah Chen')).toBeInTheDocument()
  })

  it('wires the hero primary/snooze/view-job buttons', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Send email now' }))
    expect(h.onDone).toHaveBeenCalledWith('f1')
    await fireEvent.click(screen.getByRole('button', { name: 'Snooze' }))
    expect(h.onSnooze).toHaveBeenCalledWith('f1')
    await fireEvent.click(screen.getByRole('button', { name: 'View job' }))
    expect(h.onOpenJob).toHaveBeenCalledWith('j2')
  })

  it('opens the owning job when a queue item is clicked', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: queue[0].aria }))
    expect(h.onOpenJob).toHaveBeenCalledWith('j1')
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

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import SettingsModal from '../../src/lib/components/modals/SettingsModal.svelte'
import { decorateFollowUp } from '../../src/lib/logic/followups'
import type { FollowUp, Notif } from '../../src/lib/types'
import { NOW } from '../fixtures'

const notif: Notif = { timing: 'sameday', email: true, text: false }
const fuRaw: FollowUp = { id: 'f1', jobId: 'j2', action: 'Email Sarah Chen', detail: '', channel: 'email', dueAt: '2026-07-08T15:00:00Z', timing: 'sameday' }
const fu = decorateFollowUp(fuRaw, { company: 'Figma', role: 'Sr. Product Designer' }, NOW, false)

function setup(props = {}) {
  const handlers = { onTiming: vi.fn(), onToggleEmail: vi.fn(), onToggleText: vi.fn(), onSetChannel: vi.fn(), onSetTiming: vi.fn(), onClose: vi.fn() }
  render(SettingsModal, { props: { notif, fus: [fu], ...handlers, ...props } })
  return handlers
}

describe('SettingsModal', () => {
  it('announces failed changes inside the dialog', () => {
    setup({ error: 'Settings could not be saved' })
    expect(screen.getByRole('alert')).toHaveTextContent('Settings could not be saved')
  })

  it('reflects the default channel toggles via aria-pressed', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Email' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Text' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('changes the default timing and toggles a channel', async () => {
    const h = setup()
    await fireEvent.change(screen.getByLabelText('Remind me by default'), { target: { value: '1day' } })
    expect(h.onTiming).toHaveBeenCalledWith('1day')
    await fireEvent.click(screen.getByRole('button', { name: 'Email' }))
    expect(h.onToggleEmail).toHaveBeenCalledOnce()
  })

  it('sets per-follow-up channel and timing', async () => {
    const h = setup()
    await fireEvent.change(screen.getByLabelText('Channel for Email Sarah Chen'), { target: { value: 'text' } })
    expect(h.onSetChannel).toHaveBeenCalledWith('f1', 'text')
    await fireEvent.change(screen.getByLabelText('Reminder timing for Email Sarah Chen'), { target: { value: '2day' } })
    expect(h.onSetTiming).toHaveBeenCalledWith('f1', '2day')
  })

  it('closes via Done', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(h.onClose).toHaveBeenCalledOnce()
  })
})

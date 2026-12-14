import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listJobs, setJobStatus } from '../../src/lib/data/jobs'
import { rescheduleFollowUp } from '../../src/lib/data/followUps'
import { DashboardStore } from '../../src/lib/stores/dashboard.svelte'
import type { FollowUp } from '../../src/lib/types'
import { airtable, NOW } from '../fixtures'

vi.mock('../../src/lib/data/jobs', () => ({ listJobs: vi.fn(), setJobStatus: vi.fn() }))
vi.mock('../../src/lib/data/followUps', () => ({
  listFollowUps: vi.fn(), rescheduleFollowUp: vi.fn(), setFollowUpNote: vi.fn(async () => {}),
}))
vi.mock('../../src/lib/data/documents', () => ({ listDocuments: vi.fn() }))
vi.mock('../../src/lib/data/settings', () => ({ getSettings: vi.fn() }))

const checkIn: FollowUp = {
  id: 'f1', jobId: airtable.id, action: 'Check in', detail: '', channel: 'email',
  dueAt: '2026-07-08T15:00:00Z', timing: '1day',
}
const tomorrow = '2026-07-09T15:00:00.000Z'
const dayAfter = '2026-07-10T15:00:00.000Z'

function pendingWrite() {
  let resolve!: () => void
  let reject!: (error: unknown) => void
  const promise = new Promise<void>((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject }
}

// The public actions are fire-and-forget. Allow their promise callbacks to drain.
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

let store: DashboardStore
beforeEach(() => {
  vi.stubEnv('VITE_APP_NOW', NOW)
  vi.mocked(listJobs).mockRejectedValue(new Error('Offline'))
  store = new DashboardStore()
  store.jobs = [{ ...airtable }]
  store.followUps = [{ ...checkIn }]
  store.loading = false
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('dashboard optimistic writes', () => {
  it('shows the newest stage immediately and saves it after an earlier stage fails', async () => {
    const first = pendingWrite()
    vi.mocked(setJobStatus).mockReturnValueOnce(first.promise).mockResolvedValueOnce()
    store.setStatus(airtable.id, 'Applied')
    vi.stubEnv('VITE_APP_NOW', '2026-07-08T12:01:00Z')
    store.setStatus(airtable.id, 'Interview')
    expect(store.jobs[0].status).toBe('Interview')
    expect(setJobStatus).toHaveBeenCalledExactlyOnceWith(airtable.id, 'Applied', '2026-07-08T12:00:00.000Z')

    first.reject(new Error('Earlier stage failed'))
    await settle()
    expect(setJobStatus).toHaveBeenNthCalledWith(2, airtable.id, 'Interview', '2026-07-08T12:01:00.000Z')
    expect(store.jobs[0].status).toBe('Interview')
    expect(store.error).toBeNull()
    expect(listJobs).not.toHaveBeenCalled()
  })

  it('restores the stage and timestamp locally without reloading over an open draft', async () => {
    const stage = pendingWrite()
    vi.mocked(setJobStatus).mockReturnValueOnce(stage.promise)
    store.setStatus(airtable.id, 'Applied')
    store.openModal('jd', airtable.id)
    const modal = store.modal
    stage.reject({ message: 'Stage not saved' })
    await settle()

    expect(listJobs).not.toHaveBeenCalled()
    expect(store.loading).toBe(false)
    expect(store.modal).toBe(modal)
    expect(store.error).toBe('Stage not saved')
    expect(store.jobs[0]).toMatchObject({ status: airtable.status, updatedAt: airtable.updatedAt })
  })

  it('undoes an offline snooze even when a later note save clears the error', async () => {
    vi.mocked(rescheduleFollowUp).mockRejectedValueOnce(new Error('Snooze failed'))
    store.followUps.push({ ...checkIn, id: 'f2', dueAt: '2026-07-08T16:00:00Z' })
    store.snoozeFollowUp(checkIn.id)
    expect(store.followUps[0].dueAt).toBe(tomorrow)
    expect(store.hero?.id).toBe('f2')
    await settle()
    await store.updateFollowUpNote(checkIn.id, 'Discuss dates')
    expect(store.followUps[0]).toMatchObject({ dueAt: checkIn.dueAt, detail: 'Discuss dates' })
    expect(store.hero?.id).toBe(checkIn.id)
    expect(listJobs).not.toHaveBeenCalled()
  })

  it.each([true, false])('rolls two snoozes back to the last confirmed date (first saved: %s)', async (saved) => {
    const first = pendingWrite()
    vi.mocked(rescheduleFollowUp).mockReturnValueOnce(first.promise).mockRejectedValueOnce(new Error('Snooze failed'))
    store.snoozeFollowUp(checkIn.id)
    store.snoozeFollowUp(checkIn.id)
    expect(store.followUps[0].dueAt).toBe(dayAfter)
    expect(rescheduleFollowUp).toHaveBeenCalledExactlyOnceWith(checkIn.id, tomorrow)

    if (saved) first.resolve()
    else first.reject(new Error('First snooze failed'))
    await settle()
    expect(rescheduleFollowUp).toHaveBeenNthCalledWith(2, checkIn.id, dayAfter)
    expect(store.error).toBe('Snooze failed')
    expect(listJobs).not.toHaveBeenCalled()
    expect(store.followUps[0].dueAt).toBe(saved ? tomorrow : checkIn.dueAt)
  })

  it('drops queued writes and ignores late failures after a session reset', async () => {
    const old = pendingWrite()
    vi.mocked(setJobStatus).mockReturnValueOnce(old.promise).mockResolvedValueOnce()
    store.setStatus(airtable.id, 'Applied')
    store.setStatus(airtable.id, 'Interview')
    store.reset()
    store.jobs = [{ ...airtable }]
    store.setStatus(airtable.id, 'Offer')
    expect(setJobStatus).toHaveBeenNthCalledWith(2, airtable.id, 'Offer', expect.any(String))

    old.reject(new Error('Previous session'))
    await settle()
    expect(setJobStatus).toHaveBeenCalledTimes(2)
    expect(store.jobs[0].status).toBe('Offer')
    expect(store.error).toBeNull()
  })
})

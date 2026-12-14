import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { supabase } from '../../src/lib/supabase'
import { createJob, listJobs, setJobDoc, setJobJd, setJobNotify } from '../../src/lib/data/jobs'
import { createDocument, deleteDocument, listDocuments, signedUrl } from '../../src/lib/data/documents'
import { createFollowUp, deleteFollowUp, listFollowUps, rescheduleFollowUp, setFollowUpNote } from '../../src/lib/data/followUps'
import { getSettings, updateSettings } from '../../src/lib/data/settings'

// Integration tests hit the local Supabase stack (`npm run db:start && npm run db:reset`).
// They sign in as the seeded demo user (RLS scopes every query to that user), then
// create and clean up their own rows so they can run against the seeded DB in any order.
let reachable = false
beforeAll(async () => {
  const { error: authErr } = await supabase.auth.signInWithPassword({
    email: 'demo@local.test',
    password: 'password123',
  })
  if (authErr) {
    console.warn('Auth failed — skipping integration tests.', authErr.message)
    return
  }
  const { error } = await supabase.from('documents').select('id').limit(1)
  reachable = !error
  if (!reachable) console.warn('Supabase unreachable — skipping integration tests.')
})
afterAll(async () => {
  await supabase.auth.signOut()
})

async function figmaJobId(): Promise<string> {
  const { data } = await supabase.from('jobs').select('id').eq('company', 'Figma').single()
  return data!.id
}

describe('seeded reads', () => {
  it('lists the seeded documents and settings', async (ctx) => {
    if (!reachable) return ctx.skip()
    const documents = await listDocuments()
    expect(documents.length).toBeGreaterThanOrEqual(7)
    expect(documents.map((t) => t.name)).toContain('Senior Product Designer')

    const notif = await getSettings()
    expect(notif).toMatchObject({ timing: '1day', email: true, text: true })
  })

  it('maps a job with its contacts, sorted by position', async (ctx) => {
    if (!reachable) return ctx.skip()
    const jobs = await listJobs()
    const figma = jobs.find((j) => j.company === 'Figma')!
    expect(figma.status).toBe('Offer')
    expect(figma.contacts.map((c) => c.name)).toEqual(['Sarah Chen', 'Leo Kim', 'Ivy Wu'])
    // newest-first ordering
    expect(jobs[0].company).toBe('Figma')
  })

  it('lists follow-ups earliest-first', async (ctx) => {
    if (!reachable) return ctx.skip()
    const fus = await listFollowUps()
    expect(fus.length).toBeGreaterThanOrEqual(4)
    expect(fus[0].action).toBe('Email Sarah Chen')
  })
})

describe('mutations', () => {
  it('creates a job with the right defaults, then removes it', async (ctx) => {
    if (!reachable) return ctx.skip()
    const job = await createJob({ company: 'TestCo', role: '', salary: '', location: '', status: 'Applied', jd: '' })
    try {
      expect(job.role).toBe('—')
      expect(job.salary).toBe('—')
      expect(job.notify).toEqual({ email: true, text: false })
      const jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.company).toBe('TestCo')
    } finally {
      await supabase.from('jobs').delete().eq('id', job.id)
    }
  })

  it('toggles a reminder channel and persists it', async (ctx) => {
    if (!reachable) return ctx.skip()
    const id = await figmaJobId()
    await setJobNotify(id, 'text', true)
    let jobs = await listJobs()
    expect(jobs.find((j) => j.id === id)?.notify.text).toBe(true)
    await setJobNotify(id, 'text', false) // restore seed
    jobs = await listJobs()
    expect(jobs.find((j) => j.id === id)?.notify.text).toBe(false)
  })

  it('nulls a job doc reference when its document is deleted (FK SET NULL)', async (ctx) => {
    if (!reachable) return ctx.skip()
    const doc = await createDocument({ name: 'Temp Résumé', type: 'resume', role: 'Test' })
    const job = await createJob({ company: 'DocCo', role: 'X', salary: '', location: '', status: 'Applied', jd: '' })
    try {
      await setJobDoc(job.id, 'resume', doc.id)
      let jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.resumeId).toBe(doc.id)

      await deleteDocument(doc.id)
      jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.resumeId).toBeNull()
    } finally {
      await supabase.from('jobs').delete().eq('id', job.id)
      await supabase.from('documents').delete().eq('id', doc.id)
    }
  })

  it('uploads a file, resolves a signed URL, and cleans up the object on delete', async (ctx) => {
    if (!reachable) return ctx.skip()
    const file = new File(['%PDF-1.4 test'], 'sample.pdf', { type: 'application/pdf' })
    const doc = await createDocument({ name: 'Uploaded Résumé', type: 'resume', role: 'Test' }, file)
    try {
      expect(doc.filePath).toBeTruthy()
      expect(doc.fileName).toBe('sample.pdf')

      const url = await signedUrl(doc.filePath!)
      expect(url).toContain(doc.filePath!)
      const res = await fetch(url)
      expect(res.ok).toBe(true)
    } finally {
      await deleteDocument(doc.id, doc.filePath)
    }
    // the storage object is gone → a fresh signed URL still issues, but the object 404s
    const gone = await supabase.storage.from('documents').download(doc.filePath!)
    expect(gone.error).toBeTruthy()
  })

  it('saves and clears a job description', async (ctx) => {
    if (!reachable) return ctx.skip()
    const job = await createJob({ company: 'JdCo', role: 'X', salary: '', location: '', status: 'Applied', jd: '' })
    try {
      await setJobJd(job.id, 'Custom JD body')
      let jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.jd).toBe('Custom JD body')

      await setJobJd(job.id, null)
      jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.jd).toBeNull()
    } finally {
      await supabase.from('jobs').delete().eq('id', job.id)
    }
  })

  it('keeps the contact and conversation note on the same follow-up after rescheduling', async (ctx) => {
    if (!reachable) return ctx.skip()
    const jobId = await figmaJobId()
    const action = 'Check in · Recruiting team'
    const detail = 'Discussed flexible hours.\nAsk about the shift change.'
    const item = await createFollowUp({
      jobId, action, detail, channel: 'email', timing: '1day', dueAt: '2036-04-02T10:00:00Z',
    })
    try {
      await rescheduleFollowUp(item.id, '2036-04-03T10:00:00Z')
      const saved = (await listFollowUps()).find((entry) => entry.id === item.id)
      expect(saved).toMatchObject({ jobId, action, detail })
      expect(new Date(saved!.dueAt).toISOString()).toBe('2036-04-03T10:00:00.000Z')
      await setFollowUpNote(item.id, 'Updated topic')
      expect((await listFollowUps()).find((row) => row.id === item.id)).toMatchObject({
        jobId, action, detail: 'Updated topic', dueAt: saved!.dueAt,
      })
      await setFollowUpNote(item.id, '')
      expect((await listFollowUps()).find((row) => row.id === item.id)?.detail).toBe('')
    } finally {
      await deleteFollowUp(item.id)
    }
  })

  it('deletes a follow-up (done/snooze)', async (ctx) => {
    if (!reachable) return ctx.skip()
    const id = await figmaJobId()
    const { data: fu } = await supabase
      .from('follow_ups')
      .insert({ job_id: id, action: 'Temp FU', channel: 'email', due_at: '2026-07-08T15:00:00Z' })
      .select('id')
      .single()
    await deleteFollowUp(fu!.id)
    const fus = await listFollowUps()
    expect(fus.find((f) => f.id === fu!.id)).toBeUndefined()
  })

  it('updates notification defaults, then restores them', async (ctx) => {
    if (!reachable) return ctx.skip()
    await updateSettings({ timing: '3day', email: true, text: false })
    expect(await getSettings()).toMatchObject({ timing: '3day', text: false })
    await updateSettings({ timing: '1day', email: true, text: true })
    expect(await getSettings()).toMatchObject({ timing: '1day', text: true })
  })
})

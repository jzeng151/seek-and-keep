import { beforeAll, describe, expect, it } from 'vitest'
import { supabase } from '../../src/lib/supabase'
import { createJob, listJobs, setJobDoc, setJobNotify } from '../../src/lib/data/jobs'
import { createTemplate, deleteTemplate, listTemplates } from '../../src/lib/data/templates'
import { deleteFollowUp, listFollowUps } from '../../src/lib/data/followUps'
import { getSettings, updateSettings } from '../../src/lib/data/settings'

// Integration tests hit the local Supabase stack (`npm run db:start && npm run db:reset`).
// They create and clean up their own rows so they can run against the seeded DB in any order.
let reachable = false
beforeAll(async () => {
  const { error } = await supabase.from('templates').select('id').limit(1)
  reachable = !error
  if (!reachable) console.warn('Supabase unreachable — skipping integration tests.')
})

async function figmaJobId(): Promise<string> {
  const { data } = await supabase.from('jobs').select('id').eq('company', 'Figma').single()
  return data!.id
}

describe('seeded reads', () => {
  it('lists the seeded templates and settings', async (ctx) => {
    if (!reachable) return ctx.skip()
    const templates = await listTemplates()
    expect(templates.length).toBeGreaterThanOrEqual(7)
    expect(templates.map((t) => t.name)).toContain('Senior Product Designer')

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
    const job = await createJob({ company: 'TestCo', role: '', salary: '', location: '', status: 'Applied' })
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

  it('nulls a job doc reference when its template is deleted (FK SET NULL)', async (ctx) => {
    if (!reachable) return ctx.skip()
    const tpl = await createTemplate({ name: 'Temp Résumé', type: 'resume', role: 'Test' })
    const job = await createJob({ company: 'DocCo', role: 'X', salary: '', location: '', status: 'Applied' })
    try {
      await setJobDoc(job.id, 'resume', tpl.id)
      let jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.resumeId).toBe(tpl.id)

      await deleteTemplate(tpl.id)
      jobs = await listJobs()
      expect(jobs.find((j) => j.id === job.id)?.resumeId).toBeNull()
    } finally {
      await supabase.from('jobs').delete().eq('id', job.id)
      await supabase.from('templates').delete().eq('id', tpl.id)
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
    await updateSettings({ timing: '3day', text: false })
    expect(await getSettings()).toMatchObject({ timing: '3day', text: false })
    await updateSettings({ timing: '1day', text: true })
    expect(await getSettings()).toMatchObject({ timing: '1day', text: true })
  })
})

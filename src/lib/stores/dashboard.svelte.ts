import type { AppConfig, Channel, FollowUp, Job, Notif, Template, TemplateType, Timing } from '../types'
import { DEFAULT_CONFIG } from '../types'
import { computeTheme } from '../logic/theme'
import { buildTabs, computeStats } from '../logic/stats'
import { decorateJob, filterJobs } from '../logic/jobs'
import { decorateFollowUp, sortFollowUps } from '../logic/followups'
import { getNow } from '../logic/dates'
import * as jobsApi from '../data/jobs'
import * as templatesApi from '../data/templates'
import * as followUpsApi from '../data/followUps'
import * as settingsApi from '../data/settings'

export type ModalType = 'jd' | 'attach' | 'templates' | 'addjob' | 'settings' | null

/**
 * Single source of truth for the dashboard. Holds server-synced collections plus
 * UI state, exposes derived display data, and persists every mutation to Supabase
 * (optimistic local update, reload on failure).
 */
export class DashboardStore {
  jobs = $state<Job[]>([])
  templates = $state<Template[]>([])
  followUps = $state<FollowUp[]>([])
  notif = $state<Notif>({ timing: '1day', email: true, text: true })

  query = $state('')
  filter = $state('all')
  dark = $state(false)
  config = $state<AppConfig>({ ...DEFAULT_CONFIG })
  modal = $state<{ type: ModalType; jobId: string | null }>({ type: null, jobId: null })
  loading = $state(true)
  error = $state<string | null>(null)

  draftJob = $state<jobsApi.JobDraft>({ company: '', role: '', salary: '', location: '', status: 'Applied' })
  draftTpl = $state<templatesApi.TemplateDraft>({ name: '', type: 'resume', role: '' })

  now = getNow()

  theme = $derived(computeTheme(this.config.accent, this.dark))
  stats = $derived(computeStats(this.jobs, this.followUps.length))
  tabs = $derived(buildTabs(this.jobs))

  decoratedJobs = $derived.by(() =>
    filterJobs(this.jobs, this.query, this.filter).map((j) =>
      decorateJob(j, { templates: this.templates, theme: this.theme, config: this.config }),
    ),
  )

  noResults = $derived(this.decoratedJobs.length === 0)

  decoratedFollowUps = $derived.by(() =>
    sortFollowUps(this.followUps).map((fu) =>
      decorateFollowUp(fu, this.jobs.find((j) => j.id === fu.jobId), this.now, this.dark),
    ),
  )

  hero = $derived(this.decoratedFollowUps[0] ?? null)
  queue = $derived(this.decoratedFollowUps.slice(1))
  allCaughtUp = $derived(this.followUps.length === 0)

  modalJob = $derived(this.jobs.find((j) => j.id === this.modal.jobId) ?? null)
  decoratedModalJob = $derived.by(() =>
    this.modalJob
      ? decorateJob(this.modalJob, { templates: this.templates, theme: this.theme, config: this.config })
      : null,
  )

  // ---- lifecycle ----------------------------------------------------------
  async load() {
    this.loading = true
    this.error = null
    try {
      const [jobs, templates, followUps, notif] = await Promise.all([
        jobsApi.listJobs(),
        templatesApi.listTemplates(),
        followUpsApi.listFollowUps(),
        settingsApi.getSettings(),
      ])
      this.jobs = jobs
      this.templates = templates
      this.followUps = followUps
      this.notif = notif
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e)
    } finally {
      this.loading = false
    }
  }

  private async persist(fn: () => Promise<unknown>) {
    try {
      await fn()
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e)
      await this.load() // resync after a failed optimistic update
    }
  }

  // ---- UI state -----------------------------------------------------------
  setQuery(q: string) {
    this.query = q
  }
  setFilter(f: string) {
    this.filter = f
  }
  toggleDark() {
    this.dark = !this.dark
  }
  openModal(type: ModalType, jobId: string | null = null) {
    this.modal = { type, jobId }
  }
  closeModal() {
    this.modal = { type: null, jobId: null }
  }

  // ---- jobs ---------------------------------------------------------------
  toggleNotify(jobId: string, channel: Channel) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return
    const value = !job.notify[channel]
    job.notify = { ...job.notify, [channel]: value }
    this.persist(() => jobsApi.setJobNotify(jobId, channel, value))
  }

  setDoc(jobId: string, kind: TemplateType, templateId: string | null) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return
    if (kind === 'resume') job.resumeId = templateId
    else job.coverId = templateId
    this.persist(() => jobsApi.setJobDoc(jobId, kind, templateId))
  }

  async addJob() {
    if (!this.draftJob.company.trim()) return
    const draft = { ...this.draftJob }
    this.persist(async () => {
      const job = await jobsApi.createJob(draft)
      this.jobs = [job, ...this.jobs]
    }).then(() => {
      this.draftJob = { company: '', role: '', salary: '', location: '', status: 'Applied' }
      this.closeModal()
    })
  }

  // ---- templates ----------------------------------------------------------
  async addTemplate() {
    if (!this.draftTpl.name.trim()) return
    const draft = { ...this.draftTpl }
    await this.persist(async () => {
      const tpl = await templatesApi.createTemplate(draft)
      this.templates = [...this.templates, tpl]
    })
    this.draftTpl = { name: '', type: draft.type, role: '' }
  }

  removeTemplate(id: string) {
    this.templates = this.templates.filter((t) => t.id !== id)
    for (const j of this.jobs) {
      if (j.resumeId === id) j.resumeId = null
      if (j.coverId === id) j.coverId = null
    }
    this.persist(() => templatesApi.deleteTemplate(id))
  }

  templateUses(id: string): string {
    const n = this.jobs.filter((j) => j.resumeId === id || j.coverId === id).length
    return `${n} job${n === 1 ? '' : 's'}`
  }

  // ---- follow-ups ---------------------------------------------------------
  doneFollowUp(id: string) {
    this.followUps = this.followUps.filter((f) => f.id !== id)
    this.persist(() => followUpsApi.deleteFollowUp(id))
  }
  snoozeFollowUp(id: string) {
    // Same behaviour as done in the design (removed from the queue).
    this.doneFollowUp(id)
  }
  setFollowUpChannel(id: string, channel: Channel) {
    const fu = this.followUps.find((f) => f.id === id)
    if (fu) fu.channel = channel
    this.persist(() => followUpsApi.setFollowUpChannel(id, channel))
  }
  setFollowUpTiming(id: string, timing: Timing) {
    const fu = this.followUps.find((f) => f.id === id)
    if (fu) fu.timing = timing
    this.persist(() => followUpsApi.setFollowUpTiming(id, timing))
  }

  // ---- settings -----------------------------------------------------------
  setNotif(field: keyof Notif, value: Notif[keyof Notif]) {
    this.notif = { ...this.notif, [field]: value }
    this.persist(() => settingsApi.updateSettings({ [field]: value }))
  }
}

export const dashboard = new DashboardStore()

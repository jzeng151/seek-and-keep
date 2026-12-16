import type { AppConfig, Channel, Document, DocumentType, FollowUp, Job, Notif, Status, Timing } from '../types'
import { DEFAULT_CONFIG } from '../types'
import { computeTheme } from '../logic/theme'
import { buildTabs, computeStats } from '../logic/stats'
import { decorateJob, filterJobs } from '../logic/jobs'
import { decorateFollowUp, sortFollowUps } from '../logic/followups'
import { validateDocumentFile, isPdfPath } from '../logic/documents'
import { getNow, snoozedUntil } from '../logic/dates'
import * as jobsApi from '../data/jobs'
import * as documentsApi from '../data/documents'
import * as followUpsApi from '../data/followUps'
import * as settingsApi from '../data/settings'

export type ModalType = 'jd' | 'attach' | 'documents' | 'addjob' | 'settings' | 'followup' | 'experience' | null

type RowEdit = { apply: () => void; write: () => Promise<void> }

/** Readable message from a thrown value. Supabase/PostgREST errors are plain
 * `{ message, ... }` objects (not Error instances), which stringify to "[object Object]". */
function errText(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}

/**
 * Single source of truth for the dashboard. Holds server-synced collections plus
 * UI state, exposes derived display data, and persists mutations to Supabase.
 */
export class DashboardStore {
  jobs = $state<Job[]>([])
  documents = $state<Document[]>([])
  followUps = $state<FollowUp[]>([])
  notif = $state<Notif>({ timing: '1day', email: true, text: true })

  query = $state('')
  filter = $state('all')
  dark = $state(false)
  config = $state<AppConfig>({ ...DEFAULT_CONFIG })
  modal = $state<{ type: ModalType; jobId: string | null }>({ type: null, jobId: null })
  loading = $state(true)
  error = $state<string | null>(null)

  // In-app PDF viewer (signed URL + original filename for the title).
  viewerUrl = $state<string | null>(null)
  viewerName = $state('')

  draftJob = $state<jobsApi.JobDraft>({ company: '', role: '', salary: '', location: '', status: 'Applied', jd: '' })
  draftDoc = $state<documentsApi.DocumentDraft>({ name: '', type: 'resume', role: '' })
  draftDocFile = $state<File | null>(null)

  now = $state(getNow())
  saving = $state(false)
  private sessionId = 0
  private readonly pendingEdits = new Map<string, RowEdit[]>()

  theme = $derived(computeTheme(this.config.accent, this.dark))
  stats = $derived(computeStats(this.jobs, this.followUps.length))
  tabs = $derived(buildTabs(this.jobs))

  decoratedJobs = $derived.by(() =>
    filterJobs(this.jobs, this.query, this.filter).map((job) => {
      const first = this.decoratedFollowUps.find((item) => item.jobId === job.id)
      const next = first ? { label: first.whenText, urgency: first.bucket } : null
      return decorateJob({ ...job, next }, { documents: this.documents, theme: this.theme, config: this.config })
    }),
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
      ? decorateJob(this.modalJob, { documents: this.documents, theme: this.theme, config: this.config })
      : null,
  )

  // ---- lifecycle ----------------------------------------------------------
  async load() {
    const session = this.sessionId
    this.loading = true
    this.error = null
    try {
      const [jobs, documents, followUps, notif] = await Promise.all([
        jobsApi.listJobs(),
        documentsApi.listDocuments(),
        followUpsApi.listFollowUps(),
        settingsApi.getSettings(),
      ])
      if (session !== this.sessionId) return
      this.jobs = jobs
      this.documents = documents
      this.followUps = followUps
      this.notif = notif
    } catch (e) {
      if (session === this.sessionId) this.error = errText(e)
    } finally {
      if (session === this.sessionId) this.loading = false
    }
  }

  /** Clear all user data (on sign-out or account switch) so nothing leaks across sessions. */
  reset() {
    this.sessionId++
    this.pendingEdits.clear()
    this.query = ''
    this.filter = 'all'
    this.saving = false
    this.draftJob = { company: '', role: '', salary: '', location: '', status: 'Applied', jd: '' }
    this.draftDoc = { name: '', type: 'resume', role: '' }
    this.draftDocFile = null
    this.jobs = []
    this.documents = []
    this.followUps = []
    this.notif = { timing: '1day', email: true, text: true }
    this.error = null
    this.loading = true
    this.closeModal()
  }

  private async persist(fn: () => Promise<unknown>) {
    const session = this.sessionId
    this.error = null
    try {
      await fn()
    } catch (e) {
      if (session !== this.sessionId) return
      await this.load() // resync after a failed optimistic update
      if (session === this.sessionId) this.error ??= errText(e)
    }
  }

  // Show every edit immediately, but send writes for the same field in order.
  // Only a failed final edit rolls back, and only to the last confirmed value.
  private async persistEdit(key: string, restore: () => void, edit: RowEdit) {
    this.error = null
    edit.apply()
    const pending = this.pendingEdits.get(key)
    if (pending) {
      pending.push(edit)
      return
    }

    const session = this.sessionId
    const queue = [edit]
    this.pendingEdits.set(key, queue)
    while (queue.length) {
      const current = queue[0]
      try {
        await current.write()
        restore = current.apply
      } catch (e) {
        if (session === this.sessionId && queue.length === 1) {
          restore()
          this.error = errText(e)
        }
      }
      if (session !== this.sessionId) return
      queue.shift()
    }
    this.pendingEdits.delete(key)
  }

  // A failed save must leave the form and draft intact for retry.
  private async save<T>(write: () => Promise<T>, accept: (value: T) => void) {
    if (this.saving) return false
    const session = this.sessionId
    this.saving = true
    this.error = null
    try {
      const value = await write()
      if (session !== this.sessionId) return false
      accept(value)
      return true
    } catch (e) {
      if (session === this.sessionId) this.error = errText(e)
      return false
    } finally {
      if (session === this.sessionId) this.saving = false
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
    if (this.modal.type === 'documents') this.draftDocFile = null
    this.modal = { type: null, jobId: null }
    this.closeViewer()
  }
  closeViewer() {
    this.viewerUrl = null
    this.viewerName = ''
  }

  // ---- jobs ---------------------------------------------------------------
  setStatus(jobId: string, status: Status) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job || job.status === status) return
    const previous = { status: job.status, updatedAt: job.updatedAt }
    const updatedAt = getNow().toISOString()
    this.persistEdit(`status:${jobId}`, () => Object.assign(job, previous), {
      apply: () => Object.assign(job, { status, updatedAt }),
      write: () => jobsApi.setJobStatus(jobId, status, updatedAt),
    })
  }

  toggleNotify(jobId: string, channel: Channel) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return
    const value = !job.notify[channel]
    job.notify = { ...job.notify, [channel]: value }
    this.persist(() => jobsApi.setJobNotify(jobId, channel, value))
  }

  setDoc(jobId: string, kind: DocumentType, documentId: string | null) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return
    if (kind === 'resume') job.resumeId = documentId
    else job.coverId = documentId
    this.persist(() => jobsApi.setJobDoc(jobId, kind, documentId))
  }

  async updateJd(jobId: string, text: string) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return false
    const value = text.trim() ? text : null
    return this.save(() => jobsApi.setJobJd(jobId, value), () => { job.jd = value })
  }

  async addJob() {
    if (!this.draftJob.company.trim()) return
    const draft = { ...this.draftJob }
    const modal = this.modal
    await this.save(() => jobsApi.createJob(draft), (job) => {
      this.jobs = [job, ...this.jobs]
      this.filter = 'all'
      this.query = ''
      this.draftJob = { company: '', role: '', salary: '', location: '', status: 'Applied', jd: '' }
      if (modal === this.modal) this.closeModal()
    })
  }

  // ---- documents ----------------------------------------------------------
  async addDocument() {
    if (!this.draftDoc.name.trim()) return
    const file = this.draftDocFile
    if (file) {
      const err = validateDocumentFile(file)
      if (err) {
        this.error = err
        return
      }
    }
    const draft = { ...this.draftDoc }
    await this.save(() => documentsApi.createDocument(draft, file ?? undefined), (doc) => {
      this.documents = [...this.documents, doc]
      this.draftDoc = { name: '', type: draft.type, role: '' }
      this.draftDocFile = null
    })
  }

  removeDocument(id: string) {
    const doc = this.documents.find((d) => d.id === id)
    this.documents = this.documents.filter((t) => t.id !== id)
    for (const j of this.jobs) {
      if (j.resumeId === id) j.resumeId = null
      if (j.coverId === id) j.coverId = null
    }
    this.persist(() => documentsApi.deleteDocument(id, doc?.filePath))
  }

  documentUses(id: string): string {
    const n = this.jobs.filter((j) => j.resumeId === id || j.coverId === id).length
    return `${n} job${n === 1 ? '' : 's'}`
  }

  /**
   * View an uploaded file via a short-lived signed URL. PDFs open in the in-app
   * viewer on desktop; DOCX (and anything on a narrow screen, where iframe PDF
   * rendering is unreliable) opens in a new tab.
   */
  async openDocument(filePath: string, fileName = '') {
    const origin = this.modal
    this.error = null
    try {
      const url = await documentsApi.signedUrl(filePath)
      if (origin !== this.modal) return
      if (isPdfPath(filePath) && window.innerWidth >= 680) {
        // Keep the invoking dialog mounted so its drafts and native file picker survive.
        this.viewerUrl = url
        this.viewerName = fileName
      } else {
        window.open(url, '_blank', 'noopener')
      }
    } catch (e) {
      if (origin === this.modal) this.error = errText(e)
    }
  }

  // ---- follow-ups ---------------------------------------------------------
  async addFollowUp(draft: followUpsApi.FollowUpDraft) {
    const modal = this.modal
    await this.save(() => followUpsApi.createFollowUp(draft), (item) => {
      this.followUps = [...this.followUps, item]
      if (modal === this.modal) this.closeModal()
    })
  }
  async updateFollowUpNote(id: string, detail: string) {
    const item = this.followUps.find((f) => f.id === id)
    if (!item) return false
    return this.save(() => followUpsApi.setFollowUpNote(id, detail), () => { item.detail = detail })
  }
  doneFollowUp(id: string) {
    this.followUps = this.followUps.filter((f) => f.id !== id)
    this.persist(() => followUpsApi.deleteFollowUp(id))
  }
  snoozeFollowUp(id: string) {
    const item = this.followUps.find((f) => f.id === id)
    if (!item) return
    const previous = item.dueAt
    const dueAt = snoozedUntil(previous, getNow())
    this.persistEdit(`snooze:${id}`, () => { item.dueAt = previous }, {
      apply: () => { item.dueAt = dueAt },
      write: () => followUpsApi.rescheduleFollowUp(id, dueAt),
    })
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
    this.persist(() => settingsApi.updateSettings(this.notif))
  }
}

export const dashboard = new DashboardStore()

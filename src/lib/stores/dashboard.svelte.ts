import type { AppConfig, Channel, Document, DocumentType, FollowUp, Job, Notif, Timing } from '../types'
import { DEFAULT_CONFIG } from '../types'
import { computeTheme } from '../logic/theme'
import { buildTabs, computeStats } from '../logic/stats'
import { decorateJob, filterJobs } from '../logic/jobs'
import { decorateFollowUp, sortFollowUps } from '../logic/followups'
import { validateDocumentFile, isPdfPath } from '../logic/documents'
import { getNow } from '../logic/dates'
import * as jobsApi from '../data/jobs'
import * as documentsApi from '../data/documents'
import * as followUpsApi from '../data/followUps'
import * as settingsApi from '../data/settings'

export type ModalType = 'jd' | 'attach' | 'documents' | 'addjob' | 'settings' | 'viewer' | null

/** Readable message from a thrown value. Supabase/PostgREST errors are plain
 * `{ message, ... }` objects (not Error instances), which stringify to "[object Object]". */
function errText(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}

/**
 * Single source of truth for the dashboard. Holds server-synced collections plus
 * UI state, exposes derived display data, and persists every mutation to Supabase
 * (optimistic local update, reload on failure).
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

  now = getNow()

  theme = $derived(computeTheme(this.config.accent, this.dark))
  stats = $derived(computeStats(this.jobs, this.followUps.length))
  tabs = $derived(buildTabs(this.jobs))

  decoratedJobs = $derived.by(() =>
    filterJobs(this.jobs, this.query, this.filter).map((j) =>
      decorateJob(j, { documents: this.documents, theme: this.theme, config: this.config }),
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
      ? decorateJob(this.modalJob, { documents: this.documents, theme: this.theme, config: this.config })
      : null,
  )

  // ---- lifecycle ----------------------------------------------------------
  async load() {
    this.loading = true
    this.error = null
    try {
      const [jobs, documents, followUps, notif] = await Promise.all([
        jobsApi.listJobs(),
        documentsApi.listDocuments(),
        followUpsApi.listFollowUps(),
        settingsApi.getSettings(),
      ])
      this.jobs = jobs
      this.documents = documents
      this.followUps = followUps
      this.notif = notif
    } catch (e) {
      this.error = errText(e)
    } finally {
      this.loading = false
    }
  }

  /** Clear all user data (on sign-out or account switch) so nothing leaks across sessions. */
  reset() {
    this.jobs = []
    this.documents = []
    this.followUps = []
    this.notif = { timing: '1day', email: true, text: true }
    this.error = null
    this.loading = true
    this.closeModal()
  }

  private async persist(fn: () => Promise<unknown>) {
    try {
      await fn()
    } catch (e) {
      this.error = errText(e)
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

  setDoc(jobId: string, kind: DocumentType, documentId: string | null) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return
    if (kind === 'resume') job.resumeId = documentId
    else job.coverId = documentId
    this.persist(() => jobsApi.setJobDoc(jobId, kind, documentId))
  }

  /** Save the job-description text (empty string clears it back to the fallback). */
  updateJd(jobId: string, text: string) {
    const job = this.jobs.find((j) => j.id === jobId)
    if (!job) return
    const value = text.trim() ? text : null
    job.jd = value
    this.persist(() => jobsApi.setJobJd(jobId, value))
  }

  async addJob() {
    if (!this.draftJob.company.trim()) return
    const draft = { ...this.draftJob }
    this.persist(async () => {
      const job = await jobsApi.createJob(draft)
      this.jobs = [job, ...this.jobs]
    }).then(() => {
      this.draftJob = { company: '', role: '', salary: '', location: '', status: 'Applied', jd: '' }
      this.closeModal()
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
    await this.persist(async () => {
      const doc = await documentsApi.createDocument(draft, file ?? undefined)
      this.documents = [...this.documents, doc]
    })
    this.draftDoc = { name: '', type: draft.type, role: '' }
    this.draftDocFile = null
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
    try {
      const url = await documentsApi.signedUrl(filePath)
      if (isPdfPath(filePath) && window.innerWidth >= 680) {
        this.viewerUrl = url
        this.viewerName = fileName
        this.openModal('viewer')
      } else {
        window.open(url, '_blank')
      }
    } catch (e) {
      this.error = errText(e)
    }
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
    this.persist(() => settingsApi.updateSettings(this.notif))
  }
}

export const dashboard = new DashboardStore()

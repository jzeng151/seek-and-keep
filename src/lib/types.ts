// App-facing domain types. These mirror the design's DCLogic `state` shape and are
// mapped to/from Supabase rows in `src/lib/data/*`.

export const STATUSES = [
  'Saved',
  'Applied',
  'Phone screen',
  'Interview',
  'Offer',
  'Accepted',
  'Rejected',
  'Ghosted',
] as const
export type Status = (typeof STATUSES)[number]

export type Urgency = 'today' | 'soon' | 'later'
export type Channel = 'email' | 'text'
export type DocumentType = 'resume' | 'cover'
export type Bucket = 'today' | 'soon' | 'later'
export type Timing = 'sameday' | '1day' | '2day' | '3day'

export interface Document {
  id: string
  type: DocumentType
  name: string
  role: string
  filePath: string | null
  fileName: string | null
}

export interface Contact {
  name: string
  role: string
  email: string
}

export interface Job {
  id: string
  company: string
  role: string
  salary: string
  location: string
  status: Status
  /** ISO timestamp; formatted for display via logic/dates. */
  updatedAt: string
  notify: { email: boolean; text: boolean }
  resumeId: string | null
  coverId: string | null
  next: { label: string; urgency: Urgency } | null
  jd: string | null
  contacts: Contact[]
}

export interface FollowUp {
  id: string
  jobId: string
  action: string
  detail: string
  channel: Channel
  /** ISO timestamp; the today/soon/later bucket is derived from this. */
  dueAt: string
  timing: Timing
}

export interface Notif {
  timing: Timing
  email: boolean
  text: boolean
}

/** Design props → app-level display config. */
export interface AppConfig {
  accent: string
  density: 'comfortable' | 'compact'
  showSalary: boolean
}

export const DEFAULT_CONFIG: AppConfig = {
  accent: '#88391f',
  density: 'comfortable',
  showSalary: true,
}

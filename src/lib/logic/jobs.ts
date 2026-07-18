import type { AppConfig, Document, Job } from '../types'
import type { Theme } from './theme'
import { statusStyle } from './status'
import { formatUpdated } from './dates'

// Contact avatar palette, verbatim from DCLogic.AV.
export const AV = ['#6C5FBF', '#3B8A75', '#C0754A', '#4A7FB5', '#B36389', '#6B8C46']

/** Initials from a person's name: first letter of the first two words. */
export function initials(name: string): string {
  const p = (name || '').split(' ').filter(Boolean)
  return ((p[0] || '')[0] || '') + ((p[1] || '')[0] || '')
}

/** Two-letter company monogram. */
export function companyInitials(company: string): string {
  return (company || '').slice(0, 2).toUpperCase()
}

/** Fallback job-description text when a job has no stored JD (design's jdFor). */
export function jdFor(job: Pick<Job, 'company' | 'role' | 'salary' | 'location' | 'jd'>): string {
  if (job.jd) return job.jd
  return `About the role
${job.company} is hiring a ${job.role} to help shape products used by millions. You'll work end-to-end with product, engineering, and research from early concept through launch.

What you'll do
•  Own design for core product areas, from flows to final UI
•  Turn ambiguous problems into clear, shippable experiences
•  Contribute to and extend the design system
•  Partner with research to validate and iterate on direction

What we're looking for
•  5+ years designing consumer or B2B software
•  A portfolio that shows craft and systems thinking
•  Fluency in Figma and modern prototyping tools
•  Strong written and verbal communication

Compensation & location
${job.salary} · ${job.location}`
}

/** Filter jobs by status tab + free-text query (company/role/location). */
export function filterJobs(jobs: Job[], query: string, filter: string): Job[] {
  const q = query.trim().toLowerCase()
  const f = filter
  return jobs.filter((j) => {
    const passF = f === 'all' || j.status.toLowerCase() === f
    const passQ = !q || `${j.company} ${j.role} ${j.location}`.toLowerCase().includes(q)
    return passF && passQ
  })
}

export interface DecoratedJob {
  id: string
  company: string
  role: string
  status: Job['status']
  notify: { email: boolean; text: boolean }
  initials: string
  metaLine: string
  statusLabel: string
  statusStyle: string
  contactsLabel: string
  hasContacts: boolean
  contactsAvatars: { initials: string; color: string }[]
  mailto: string
  smsto: string
  mailAria: string
  smsAria: string
  resumeChipLabel: string
  coverChipLabel: string
  resumeAria: string
  coverAria: string
  resumeChipStyle: string
  coverChipStyle: string
  resumeFilePath: string | null
  resumeFileName: string | null
  coverFilePath: string | null
  coverFileName: string | null
  nextText: string
  nextStyle: string
  rowPad: string
  emailBtnStyle: string
  textBtnStyle: string
  emailAria: string
  textAria: string
  jdAria: string
  jdFull: string
  /** Stored JD text (empty when none) — seeds the inline editor, blank if unset. */
  jdRaw: string
}

export interface DecorateDeps {
  documents: Document[]
  theme: Theme
  config: Pick<AppConfig, 'density' | 'showSalary'>
}

const NOTIFY_ON = 'border-color:var(--accent);background:var(--accent);color:var(--accent-ink)'
const NOTIFY_OFF = 'border-color:var(--border-2);background:var(--surface);color:var(--faint)'
const CHIP_EMPTY = 'background:transparent;color:var(--muted);border:1px dashed var(--border-2)'

/** Produce the display-ready shape for a job row / JD modal. Verbatim from decorateJob(j). */
export function decorateJob(job: Job, deps: DecorateDeps): DecoratedJob {
  const { documents, theme, config } = deps
  const dark = theme.dark
  const doc = (id: string | null) => documents.find((t) => t.id === id)
  const r = doc(job.resumeId)
  const c = doc(job.coverId)
  const contacts = job.contacts || []

  const meta = [config.showSalary ? job.salary : null, job.location, `Updated ${formatUpdated(job.updatedAt)}`]
    .filter(Boolean)
    .join('   ·   ')

  const cLabel = contacts.length
    ? contacts[0].name + (contacts.length > 1 ? '  +' + (contacts.length - 1) : '')
    : 'No contacts yet'

  const nu = job.next ? job.next.urgency : null
  const nextColor =
    nu === 'today'
      ? dark
        ? '#F28B8B'
        : '#B0201A'
      : nu === 'soon'
        ? dark
          ? '#E5B057'
          : '#8A5A0A'
        : nu === 'later'
          ? 'var(--muted)'
          : 'var(--faint)'

  const resumeAtt = dark
    ? 'background:#241C3A;color:#C6ABF7;border:1px solid #3A2E5C'
    : 'background:#F1ECFB;color:#5B21B6;border:1px solid #E1D8F5'
  const coverAtt = dark
    ? 'background:#17233F;color:#8FB4F5;border:1px solid #2C3C64'
    : 'background:#EAF0FB;color:#1B3F9E;border:1px solid #D6E0F5'

  return {
    id: job.id,
    company: job.company,
    role: job.role,
    status: job.status,
    notify: job.notify,
    initials: companyInitials(job.company),
    metaLine: meta,
    statusLabel: job.status,
    statusStyle: statusStyle(job.status, dark),
    contactsLabel: cLabel,
    hasContacts: contacts.length > 0,
    contactsAvatars: contacts.slice(0, 3).map((ct, i) => ({
      initials: initials(ct.name),
      color: AV[i % AV.length],
    })),
    mailto: contacts[0] ? 'mailto:' + contacts[0].email : '#',
    smsto: '#',
    mailAria: contacts[0] ? 'Email ' + contacts[0].name : 'Email contact',
    smsAria: contacts[0] ? 'Text ' + contacts[0].name : 'Text contact',
    resumeChipLabel: r ? 'Résumé · ' + r.name : 'Attach résumé',
    coverChipLabel: c ? 'Cover · ' + c.name : 'Attach cover',
    resumeAria:
      (r ? 'Résumé attached: ' + r.name + '. ' : 'No résumé attached. ') +
      'Change for ' + job.company + ' ' + job.role,
    coverAria:
      (c ? 'Cover letter attached: ' + c.name + '. ' : 'No cover letter attached. ') +
      'Change for ' + job.company + ' ' + job.role,
    resumeChipStyle: r ? resumeAtt : CHIP_EMPTY,
    coverChipStyle: c ? coverAtt : CHIP_EMPTY,
    resumeFilePath: r?.filePath ?? null,
    resumeFileName: r?.fileName ?? null,
    coverFilePath: c?.filePath ?? null,
    coverFileName: c?.fileName ?? null,
    nextText: job.next ? job.next.label : 'No follow-up scheduled',
    nextStyle: `color:${nextColor}`,
    rowPad: config.density === 'compact' ? '11px 15px' : '15px 17px',
    emailBtnStyle: job.notify.email ? NOTIFY_ON : NOTIFY_OFF,
    textBtnStyle: job.notify.text ? NOTIFY_ON : NOTIFY_OFF,
    emailAria: (job.notify.email ? 'Turn off' : 'Turn on') + ' email reminders for ' + job.company,
    textAria: (job.notify.text ? 'Turn off' : 'Turn on') + ' text reminders for ' + job.company,
    jdAria: 'View job description for ' + job.company + ' ' + job.role,
    jdFull: jdFor(job),
    jdRaw: job.jd ?? '',
  }
}

import type { Document, Job } from '../src/lib/types'

// Reference "today" used across tests — matches the seed anchor.
export const NOW = '2026-07-08T12:00:00Z'

export const documents: Document[] = [
  { id: 'r1', type: 'resume', name: 'Senior Product Designer', role: 'Product', filePath: null, fileName: null },
  { id: 'r3', type: 'resume', name: 'Design Systems Focus', role: 'Systems', filePath: 'r3.pdf', fileName: 'design-systems.pdf' },
  { id: 'c1', type: 'cover', name: 'Fintech / Series B', role: 'Fintech', filePath: null, fileName: null },
]

export const figma: Job = {
  id: 'j2',
  company: 'Figma',
  role: 'Sr. Product Designer',
  salary: '$170–200k',
  location: 'Hybrid · SF',
  status: 'Offer',
  updatedAt: '2026-07-05T11:02:00Z',
  notify: { email: true, text: false },
  resumeId: 'r3',
  coverId: null,
  next: { label: 'Email today · 3:00 PM', urgency: 'today' },
  jd: null,
  contacts: [
    { name: 'Sarah Chen', role: 'Hiring Manager', email: 'sarah@figma.com' },
    { name: 'Leo Kim', role: 'Recruiter', email: 'leo@figma.com' },
    { name: 'Ivy Wu', role: 'Designer', email: 'ivy@figma.com' },
  ],
}

export const airtable: Job = {
  id: 'j6',
  company: 'Airtable',
  role: 'Sr. Product Designer',
  salary: '$165–195k',
  location: 'Remote · US',
  status: 'Saved',
  updatedAt: '2026-07-01T17:00:00Z',
  notify: { email: false, text: false },
  resumeId: null,
  coverId: null,
  next: null,
  jd: null,
  contacts: [],
}

/** A representative multi-status set for stats/filter tests. */
export const jobs: Job[] = [
  { ...figma },
  { ...airtable },
  { ...figma, id: 'j1', company: 'Stripe', role: 'Product Designer', location: 'Remote · US', status: 'Interview' },
  { ...figma, id: 'j8', company: 'Retool', role: 'Design Engineer', status: 'Interview' },
  { ...figma, id: 'j3', company: 'Linear', role: 'Design Engineer', status: 'Applied' },
  { ...figma, id: 'j4', company: 'Vercel', role: 'Product Designer', status: 'Phone screen' },
  { ...figma, id: 'j5', company: 'Ramp', role: 'Product Designer', status: 'Applied' },
  { ...figma, id: 'j7', company: 'Notion', role: 'Product Designer', status: 'Ghosted' },
]

import type { Database } from '../database.types'
import type { Contact, FollowUp, Job, Notif, Status, Template, Timing, Urgency } from '../types'

type JobRow = Database['public']['Tables']['jobs']['Row']
type ContactRow = Database['public']['Tables']['contacts']['Row']
type TemplateRow = Database['public']['Tables']['templates']['Row']
type FollowUpRow = Database['public']['Tables']['follow_ups']['Row']
type SettingsRow = Database['public']['Tables']['notification_settings']['Row']

export function rowToTemplate(r: TemplateRow): Template {
  return { id: r.id, type: r.type as Template['type'], name: r.name, role: r.role }
}

export function rowToContact(r: ContactRow): Contact {
  return { name: r.name, role: r.role, email: r.email }
}

export function rowToJob(r: JobRow & { contacts?: ContactRow[] }): Job {
  const contacts = (r.contacts ?? []).slice().sort((a, b) => a.position - b.position).map(rowToContact)
  return {
    id: r.id,
    company: r.company,
    role: r.role,
    salary: r.salary,
    location: r.location,
    status: r.status as Status,
    updatedAt: r.updated_at,
    notify: { email: r.notify_email, text: r.notify_text },
    resumeId: r.resume_id,
    coverId: r.cover_id,
    next: r.next_label ? { label: r.next_label, urgency: (r.next_urgency ?? 'later') as Urgency } : null,
    jd: r.jd,
    contacts,
  }
}

export function rowToFollowUp(r: FollowUpRow): FollowUp {
  return {
    id: r.id,
    jobId: r.job_id,
    action: r.action,
    detail: r.detail,
    channel: r.channel as FollowUp['channel'],
    dueAt: r.due_at,
    timing: r.timing as Timing,
  }
}

export function rowToNotif(r: SettingsRow): Notif {
  return { timing: r.timing as Timing, email: r.email, text: r.text }
}

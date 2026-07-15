import { supabase } from '../supabase'
import type { Channel, Job, Status, TemplateType } from '../types'
import { rowToJob } from './mappers'

const JOB_SELECT = '*, contacts(*)'

export interface JobDraft {
  company: string
  role: string
  salary: string
  location: string
  status: Status
}

/** All jobs with their contacts, newest first (design's array order). */
export async function listJobs(): Promise<Job[]> {
  const { data, error } = await supabase
    .from('jobs')
    .select(JOB_SELECT)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map(rowToJob)
}

/** Insert a job. Mirrors the design's addJob defaults (email reminders on). */
export async function createJob(draft: JobDraft): Promise<Job> {
  const { data, error } = await supabase
    .from('jobs')
    .insert({
      company: draft.company.trim(),
      role: draft.role.trim() || '—',
      salary: draft.salary.trim() || '—',
      location: draft.location.trim() || '—',
      status: draft.status,
      notify_email: true,
      notify_text: false,
    })
    .select(JOB_SELECT)
    .single()
  if (error) throw error
  return rowToJob(data)
}

/** Toggle one reminder channel. */
export async function setJobNotify(id: string, channel: Channel, value: boolean): Promise<void> {
  const patch = channel === 'email' ? { notify_email: value } : { notify_text: value }
  const { error } = await supabase.from('jobs').update(patch).eq('id', id)
  if (error) throw error
}

/** Attach or clear a résumé/cover template on a job. */
export async function setJobDoc(id: string, kind: TemplateType, templateId: string | null): Promise<void> {
  const patch = kind === 'resume' ? { resume_id: templateId } : { cover_id: templateId }
  const { error } = await supabase.from('jobs').update(patch).eq('id', id)
  if (error) throw error
}

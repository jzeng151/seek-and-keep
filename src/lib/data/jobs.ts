import { supabase } from '../supabase'
import type { Channel, Job, Status, DocumentType } from '../types'
import { rowToJob } from './mappers'

const JOB_SELECT = '*, contacts(*)'

export interface JobDraft {
  company: string
  role: string
  salary: string
  location: string
  status: Status
  jd: string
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
      jd: draft.jd.trim() || null,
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

/** Attach or clear a résumé/cover document on a job. */
export async function setJobDoc(id: string, kind: DocumentType, documentId: string | null): Promise<void> {
  const patch = kind === 'resume' ? { resume_id: documentId } : { cover_id: documentId }
  const { error } = await supabase.from('jobs').update(patch).eq('id', id)
  if (error) throw error
}

/** Save (or clear, when null) the job description text. */
export async function setJobJd(id: string, jd: string | null): Promise<void> {
  const { error } = await supabase.from('jobs').update({ jd }).eq('id', id)
  if (error) throw error
}

export async function setJobStatus(id: string, status: Status, updatedAt: string): Promise<void> {
  const { error } = await supabase.from('jobs')
    .update({ status, updated_at: updatedAt }).eq('id', id).select('id').single()
  if (error) throw error
}

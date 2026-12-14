import { supabase } from '../supabase'
import type { Channel, FollowUp, Timing } from '../types'
import { rowToFollowUp } from './mappers'

/** Follow-ups ordered by due date (earliest = hero). */
export async function listFollowUps(): Promise<FollowUp[]> {
  const { data, error } = await supabase
    .from('follow_ups')
    .select('*')
    .order('due_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map(rowToFollowUp)
}

export type FollowUpDraft = Omit<FollowUp, 'id'>

export async function createFollowUp(draft: FollowUpDraft): Promise<FollowUp> {
  const { jobId, dueAt, ...fields } = draft
  const { data, error } = await supabase.from('follow_ups')
    .insert({ ...fields, job_id: jobId, due_at: dueAt }).select().single()
  if (error) throw error
  return rowToFollowUp(data)
}

export async function rescheduleFollowUp(id: string, dueAt: string): Promise<void> {
  const { error } = await supabase.from('follow_ups')
    .update({ due_at: dueAt }).eq('id', id).select('id').single()
  if (error) throw error
}

export async function setFollowUpNote(id: string, detail: string): Promise<void> {
  const { error } = await supabase.from('follow_ups')
    .update({ detail }).eq('id', id).select('id').single()
  if (error) throw error
}

export async function deleteFollowUp(id: string): Promise<void> {
  const { error } = await supabase.from('follow_ups').delete().eq('id', id)
  if (error) throw error
}

export async function setFollowUpChannel(id: string, channel: Channel): Promise<void> {
  const { error } = await supabase.from('follow_ups').update({ channel }).eq('id', id)
  if (error) throw error
}

export async function setFollowUpTiming(id: string, timing: Timing): Promise<void> {
  const { error } = await supabase.from('follow_ups').update({ timing }).eq('id', id)
  if (error) throw error
}

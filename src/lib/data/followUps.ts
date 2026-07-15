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

/** Done / snooze both remove the follow-up in the design; we delete the row. */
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

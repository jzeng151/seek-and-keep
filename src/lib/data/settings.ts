import { supabase } from '../supabase'
import type { Notif } from '../types'
import { rowToNotif } from './mappers'

/** The singleton notification-defaults row (id = 1). */
export async function getSettings(): Promise<Notif> {
  const { data, error } = await supabase
    .from('notification_settings')
    .select('*')
    .eq('id', 1)
    .single()
  if (error) throw error
  return rowToNotif(data)
}

export async function updateSettings(patch: Partial<Notif>): Promise<void> {
  const { error } = await supabase.from('notification_settings').update(patch).eq('id', 1)
  if (error) throw error
}

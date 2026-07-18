import { supabase } from '../supabase'
import type { Notif } from '../types'
import { rowToNotif } from './mappers'

const DEFAULT_NOTIF: Notif = { timing: '1day', email: true, text: true }

/**
 * The singleton notification-defaults row (id = 1). Returns defaults when the row
 * is absent (a fresh, unseeded database) rather than erroring.
 */
export async function getSettings(): Promise<Notif> {
  const { data, error } = await supabase
    .from('notification_settings')
    .select('*')
    .maybeSingle()
  if (error) throw error
  return data ? rowToNotif(data) : { ...DEFAULT_NOTIF }
}

/** Persist the notification defaults, creating the caller's row if it doesn't exist yet. */
export async function updateSettings(notif: Notif): Promise<void> {
  const { error } = await supabase
    .from('notification_settings')
    .upsert({ ...notif }, { onConflict: 'user_id' })
  if (error) throw error
}

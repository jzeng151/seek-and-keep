import { supabase } from '../supabase'
import type { Json, Tables } from '../database.types'
import { sameSelection, type Bullet, type LibraryEntry } from '../logic/experience'

function isBullet(value: Json): value is Bullet {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && typeof value.id === 'string' && typeof value.text === 'string' && typeof value.tags === 'string'
}

function fromRow({ id, revision, title, details, bullets }: Tables<'experiences'>): LibraryEntry {
  if (!Array.isArray(bullets) || !bullets.every(isBullet)) throw new Error('Could not read the saved bullets.')
  return { id, revision, title, details, bullets }
}

export async function listExperiences(owner: string) {
  const { data, error } = await supabase.from('experiences').select('*').eq('user_id', owner)
    .order('created_at', { ascending: false }).order('id')
  if (error) throw error
  return data.map(fromRow)
}

const conflict = 'This experience changed in another tab. Reopen the library to see the latest version.'

export async function saveExperiences(owner: string, entries: LibraryEntry[], attemptedIds?: readonly string[]) {
  const first = entries[0]
  const table = supabase.from('experiences')
  const now = Date.now()
  // Editing one entry should never overwrite a newer revision. An import is
  // one INSERT, so a rejected batch can't leave a partially imported résumé.
  const query = first.revision
    ? table.update({ ...first, revision: first.revision + 1 }).eq('user_id', owner)
        .eq('id', first.id).eq('revision', first.revision)
    : table.insert(entries.map((entry, i) => ({
        ...entry, user_id: owner, revision: 1,
        // The database default is identical across a batch. Preserve import order on reload.
        created_at: new Date(now - i).toISOString(),
      })))
  const { data, error } = await query.select('*')
  if (error?.code === '23505' || (!error && data.length !== entries.length)) {
    // A committed write can lose its response. Never overwrite a conflicting
    // edit or repeat the insert: only acknowledge an exact, owner-checked replay.
    const stored = await supabase.from('experiences').select('*').eq('user_id', owner)
      .in('id', attemptedIds ?? entries.map(e => e.id)).order('created_at', { ascending: false })
    if (stored.error) throw stored.error
    const existing = stored.data.map(fromRow)
    if (existing[0]?.revision !== first.revision + 1 || !sameSelection(existing, entries)) {
      throw new Error(attemptedIds ? 'Your review differs from the earlier import. Please reopen the library to see what was saved.' : conflict)
    }
    return existing
  }
  if (error) throw error
  return data.map(fromRow)
}

export async function deleteExperience(owner: string, entry: LibraryEntry) {
  const { data, error } = await supabase.from('experiences').delete().eq('user_id', owner)
    .eq('id', entry.id).eq('revision', entry.revision).select('id')
  if (error) throw error
  if (!data.length) throw new Error(conflict)
}

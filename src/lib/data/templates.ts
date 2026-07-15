import { supabase } from '../supabase'
import type { Template, TemplateType } from '../types'
import { rowToTemplate } from './mappers'

export interface TemplateDraft {
  name: string
  type: TemplateType
  role: string
}

export async function listTemplates(): Promise<Template[]> {
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map(rowToTemplate)
}

export async function createTemplate(draft: TemplateDraft): Promise<Template> {
  const { data, error } = await supabase
    .from('templates')
    .insert({ name: draft.name.trim(), type: draft.type, role: draft.role.trim() || 'General' })
    .select('*')
    .single()
  if (error) throw error
  return rowToTemplate(data)
}

/** Deleting a template nulls its references on jobs (FK ON DELETE SET NULL). */
export async function deleteTemplate(id: string): Promise<void> {
  const { error } = await supabase.from('templates').delete().eq('id', id)
  if (error) throw error
}

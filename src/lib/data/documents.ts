import { supabase } from '../supabase'
import type { Document, DocumentType } from '../types'
import { extensionOf } from '../logic/documents'
import { rowToDocument } from './mappers'

const BUCKET = 'documents'

export interface DocumentDraft {
  name: string
  type: DocumentType
  role: string
}

export async function listDocuments(): Promise<Document[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map(rowToDocument)
}

/**
 * Insert a document. When `file` is present, upload it to `documents/<uuid>.<ext>`
 * first, then store the path + original filename on the row; otherwise metadata only.
 */
export async function createDocument(draft: DocumentDraft, file?: File): Promise<Document> {
  let filePath: string | null = null
  let fileName: string | null = null

  if (file) {
    filePath = `${crypto.randomUUID()}.${extensionOf(file.name)}`
    fileName = file.name
    const up = await supabase.storage.from(BUCKET).upload(filePath, file)
    if (up.error) throw up.error
  }

  const { data, error } = await supabase
    .from('documents')
    .insert({
      name: draft.name.trim(),
      type: draft.type,
      role: draft.role.trim() || 'General',
      file_path: filePath,
      file_name: fileName,
    })
    .select('*')
    .single()
  if (error) throw error
  return rowToDocument(data)
}

/**
 * Delete a document. Removes its storage object first (if any), then the row.
 * The FK ON DELETE SET NULL clears any job references.
 */
export async function deleteDocument(id: string, filePath?: string | null): Promise<void> {
  if (filePath) {
    const rm = await supabase.storage.from(BUCKET).remove([filePath])
    if (rm.error) throw rm.error
  }
  const { error } = await supabase.from('documents').delete().eq('id', id)
  if (error) throw error
}

/** Short-lived signed URL for viewing/downloading an uploaded file (default 5 min). */
export async function signedUrl(path: string, expiresIn = 300): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresIn)
  if (error) throw error
  return data.signedUrl
}

// Framework-free rules for uploaded document files. Enforced client-side; the
// storage bucket's own cap is the only server backstop (see the design spec).

export const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export const ACCEPTED_EXTENSIONS = ['pdf', 'docx'] as const

const ACCEPTED_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

/** Lowercased extension without the dot, or '' when the name has none. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

/** Whether a stored file path points at a PDF (the only type we render inline in an iframe). */
export function isPdfPath(path: string): boolean {
  return extensionOf(path) === 'pdf'
}

/**
 * Validate a picked file. Returns an error message to show the user, or null
 * when the file is acceptable. Accepts PDF/DOCX up to MAX_BYTES; the MIME check
 * is skipped when the browser leaves `file.type` empty.
 */
export function validateDocumentFile(file: File): string | null {
  const ext = extensionOf(file.name)
  const extOk = (ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)
  const mimeOk = !file.type || ACCEPTED_MIME.has(file.type)
  if (!extOk || !mimeOk) return 'Only PDF or DOCX files are allowed.'
  if (file.size > MAX_BYTES) return 'File must be 5 MB or smaller.'
  return null
}

import { describe, it, expect } from 'vitest'
import { validateDocumentFile, extensionOf, isPdfPath, MAX_BYTES } from '../../src/lib/logic/documents'

function fileOf(name: string, type: string, size = 1024): File {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}

describe('extensionOf', () => {
  it('returns the lowercased extension', () => {
    expect(extensionOf('Résumé.PDF')).toBe('pdf')
    expect(extensionOf('cover.docx')).toBe('docx')
  })
  it('returns empty string when there is no extension', () => {
    expect(extensionOf('noext')).toBe('')
  })
})

describe('isPdfPath', () => {
  it('is true for a .pdf path', () => {
    expect(isPdfPath('a1b2.pdf')).toBe(true)
    expect(isPdfPath('a1b2.PDF')).toBe(true)
  })
  it('is false for docx and unknown', () => {
    expect(isPdfPath('a1b2.docx')).toBe(false)
    expect(isPdfPath('noext')).toBe(false)
  })
})

describe('validateDocumentFile', () => {
  it('accepts a PDF', () => {
    expect(validateDocumentFile(fileOf('resume.pdf', 'application/pdf'))).toBeNull()
  })

  it('accepts a DOCX', () => {
    const docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    expect(validateDocumentFile(fileOf('resume.docx', docx))).toBeNull()
  })

  it('rejects a wrong type', () => {
    expect(validateDocumentFile(fileOf('notes.txt', 'text/plain'))).toMatch(/PDF or DOCX/)
  })

  it('rejects an oversize file', () => {
    expect(validateDocumentFile(fileOf('big.pdf', 'application/pdf', MAX_BYTES + 1))).toMatch(/5 MB/)
  })
})

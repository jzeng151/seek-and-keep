import { isPdfPath, validateDocumentFile } from './documents'

const maxText = 80_000

async function pdfText(bytes: Uint8Array) {
  const [pdf, worker] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdf.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdf.getDocument({ data: bytes, useWorkerFetch: false, useWasm: false })
  try {
    const document = await task.promise
    if (document.numPages > 20) throw new RangeError()
    let text = ''
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i)
      const content = await page.getTextContent()
      for (const item of content.items) {
        if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '')
        if (text.length > maxText) throw new RangeError()
      }
      text += '\n'
      page.cleanup()
    }
    return text
  } finally { await task.destroy() }
}

async function docxText(bytes: Uint8Array) {
  const { unzipSync } = await import('fflate')
  // Read only the main story, not media, embedded files or external links.
  const path = 'word/document.xml'
  let found = false
  const document = unzipSync(bytes, {
    filter(entry) {
      if (entry.name !== path) return false
      if (found || entry.originalSize > 4_000_000) throw new RangeError()
      found = true
      return true
    },
  })[path]
  if (!document) throw new Error()
  const xml = new TextDecoder().decode(document)
  if (/<!DOCTYPE/i.test(xml)) throw new Error()
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'document') throw new Error()
  const ns = doc.documentElement.namespaceURI
  for (const deletion of Array.from(doc.getElementsByTagNameNS(ns, 'del'))) deletion.remove()
  return Array.from(doc.getElementsByTagNameNS(ns, 'p'), p => {
    const style = p.getElementsByTagNameNS(ns, 'pStyle')[0]?.getAttributeNS(ns, 'val') ?? ''
    const list = p.getElementsByTagNameNS(ns, 'numPr').length || /^List(Bullet|Number)/i.test(style)
    const line = Array.from(p.getElementsByTagNameNS(ns, '*'), node => {
      if (node.localName === 't') return node.textContent
      return node.localName === 'tab' || node.localName === 'br' ? ' ' : ''
    }).join('').trim()
    return list && line ? `• ${line}` : line
  }).join('\n')
}

/** Parse in the browser, never send the original document or follow embedded links. */
export async function readResume(file: File): Promise<string> {
  const problem = validateDocumentFile(file)
  if (problem) throw new Error(problem)
  let text: string
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    text = (await (isPdfPath(file.name) ? pdfText(bytes) : docxText(bytes))).trim()
    if (text.length > maxText) throw new RangeError()
  } catch (e) {
    if (e instanceof RangeError) throw new Error('This résumé is too long. Paste one section at a time.')
    throw new Error('Could not read this file. Try an unlocked PDF or DOCX, or paste the text below.')
  }
  if (!text) throw new Error('No readable text found. For scanned résumés, paste the text below.')
  return text
}

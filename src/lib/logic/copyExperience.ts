import type { Experience } from './experience'

export type CopyContent = { text: string; html: string }

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', '<br>')
}

export function bulletContent(text: string): CopyContent {
  return { text, html: escape(text) }
}

/** Only selected text belongs on the clipboard, never skill tags or private job details. */
export function sectionContent(sections: Experience[], headings = true): CopyContent {
  const plain: string[] = []
  const rich: string[] = []
  for (const { title, details, bullets } of sections) {
    const lines = headings ? [title, details].filter(Boolean) : []
    plain.push([...lines, ...bullets.map(b => `• ${b.text}`)].join('\n'))
    if (headings) rich.push(`<p><strong>${escape(title)}</strong>${details ? `<br>${escape(details)}` : ''}</p>`)
    rich.push(`<ul>${bullets.map(b => `<li>${escape(b.text)}</li>`).join('')}</ul>`)
  }
  return { text: plain.join('\n\n'), html: rich.join('') }
}

export async function copyExperience({ text, html }: CopyContent, formatted: boolean) {
  if (formatted && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    await navigator.clipboard.write([new ClipboardItem({
      'text/plain': new Blob([text], { type: 'text/plain' }),
      'text/html': new Blob([html], { type: 'text/html' }),
    })])
    return 'Copied with formatting.'
  }
  await navigator.clipboard.writeText(text)
  return 'Copied as plain text.'
}

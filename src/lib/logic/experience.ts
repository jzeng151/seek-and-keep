export type Bullet = { id: string; text: string; tags: string }
export type Experience = { id: string; title: string; details: string; bullets: Bullet[] }
export type LibraryEntry = Experience & { revision: number }

/** Compare the content, not the key order Postgres chose for JSON objects. */
export function sameSelection(a: Experience[], b: Experience[]) {
  const fields = ['id', 'title', 'details', 'bullets', 'text', 'tags']
  return JSON.stringify(a, fields) === JSON.stringify(b, fields)
}

export function newBullet(text = ''): Bullet {
  return { id: crypto.randomUUID(), text, tags: '' }
}

export function newExperience(): LibraryEntry {
  return { id: crypto.randomUUID(), revision: 0, title: '', details: '', bullets: [newBullet()] }
}

export function cleanExperience(entry: LibraryEntry): LibraryEntry {
  return {
    ...entry, title: entry.title.trim(), details: entry.details.trim(),
    bullets: entry.bullets.map(b => ({ ...b, text: b.text.trim(), tags: b.tags.trim() })),
  }
}

const marker = /^(?:[•‣◦▪●★◆✓·\uf0b7]|[-–—*]|\d+[.)]\s)\s*/u
const category = /^(?:(?:work|professional|relevant|volunteer|other) experience|experience|employment(?: history)?|projects|education|skills|certifications|awards|summary|references):?$/i

/** Conservative first pass, always reviewed before import. Lines above a
 * list supply its heading. Lowercase continuations often come from PDF wraps. */
export function parseExperiences(text: string): LibraryEntry[] {
  const entries: LibraryEntry[] = []
  const lines = text.replace(/^([•‣◦▪●★◆✓·\uf0b7*–—-])[ \t]*\r?\n/gmu, '$1 ')
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const marked = lines.some(line => marker.test(line))
  let headings: string[] = []
  let current: LibraryEntry | undefined
  let section = ''
  for (const line of lines) {
    if (category.test(line)) {
      section = line.replace(/:$/, '')
      headings = []
      current = undefined
      continue
    }
    if (!marker.test(line) && (marked || (!headings.length && !current))) {
      const last = current?.bullets.at(-1)
      const continuation = /^(?:\p{Ll}|\p{Sc}|\d+[,.\d]*%)/u.test(line) || /[.!?]$/.test(line)
      if (last && !headings.length && continuation && !/[.!?]$/.test(last.text)) {
        last.text += ` ${line}`
      } else if (!line.includes('@')) headings.push(line)
      continue
    }
    const content = line.replace(marker, '').trim()
    if (!content) continue
    if (!current || headings.length) {
      const header = headings.slice(-2)
      current = { ...newExperience(), title: header[0] || section, details: header[1] ?? '', bullets: [] }
      entries.push(current)
      headings = []
    }
    current.bullets.push(newBullet(content))
  }
  return entries
}

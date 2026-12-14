import type { Bucket } from '../types'

// Use the browser’s local calendar, matching datetime-local inputs. Tests run in UTC.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_MS = 86_400_000

function toDate(d: Date | string): Date {
  return typeof d === 'string' ? new Date(d) : d
}

/**
 * "Now" for the app. Defaults to the real clock but can be pinned via VITE_APP_NOW
 * (ISO string) so the seeded demo reproduces the design's follow-up buckets.
 * Pure logic functions take `now` explicitly; only callers use this default.
 */
export function getNow(): Date {
  const pinned = import.meta.env?.VITE_APP_NOW
  return pinned ? new Date(pinned) : new Date()
}

/** Map local calendar dates to UTC midnights so DST days count as whole days. */
function calendarDay(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Whole-day difference (dueAt − now), in local calendar days. */
export function dayDiff(dueAt: Date | string, now: Date | string): number {
  return Math.round((calendarDay(toDate(dueAt)) - calendarDay(toDate(now))) / DAY_MS)
}

/** today = due today or overdue; soon = 1–2 days out; later = 3+ days out. */
export function bucketFor(dueAt: Date | string, now: Date | string): Bucket {
  const d = dayDiff(dueAt, now)
  if (d <= 0) return 'today'
  if (d <= 2) return 'soon'
  return 'later'
}

export function formatTime(d: Date | string): string {
  const date = toDate(d)
  const h = date.getHours()
  const m = date.getMinutes()
  const period = h < 12 ? 'AM' : 'PM'
  const h12 = h % 12 || 12
  return `${h12}:${String(m).padStart(2, '0')} ${period}`
}

export function formatMonthDay(d: Date | string): string {
  const date = toDate(d)
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`
}

/** "Updated" timestamp for a job row, e.g. "Jul 5 · 11:02 AM". */
export function formatUpdated(iso: string): string {
  return `${formatMonthDay(iso)} · ${formatTime(iso)}`
}

/** Full follow-up label: "Today · 3:00 PM" / "Tomorrow · …" / "Fri · …" / "Jul 12 · …". */
export function formatWhenText(dueAt: Date | string, now: Date | string): string {
  const d = dayDiff(dueAt, now)
  const time = formatTime(dueAt)
  if (d < 0) return `Overdue · ${formatMonthDay(dueAt)} · ${time}`
  if (d === 0) return `Today · ${time}`
  if (d === 1) return `Tomorrow · ${time}`
  if (d === 2) return `${WEEKDAYS[toDate(dueAt).getDay()]} · ${time}`
  return `${formatMonthDay(dueAt)} · ${time}`
}

/** Compact chip label: "Today" / "Tomorrow" / "Fri" / "Jul 12". */
export function formatWhenShort(dueAt: Date | string, now: Date | string): string {
  const d = dayDiff(dueAt, now)
  if (d < 0) return 'Overdue'
  if (d === 0) return 'Today'
  if (d === 1) return 'Tomorrow'
  if (d === 2) return WEEKDAYS[toDate(dueAt).getDay()]
  return formatMonthDay(dueAt)
}

/** Uppercase kicker for the hero card: "TODAY · 3:00 PM". */
export function formatHeroWhen(dueAt: Date | string, now: Date | string): string {
  return formatWhenText(dueAt, now).toUpperCase()
}

/** Dashboard subtitle date: "Tuesday · July 8, 2026". */
export function formatLongDate(d: Date | string): string {
  const date = toDate(d)
  return `${WEEKDAYS_FULL[date.getDay()]} · ${MONTHS_FULL[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

/** Postpone to the next calendar day; overdue items always move into the future. */
export function snoozedUntil(dueAt: string, now: Date): string {
  const due = new Date(dueAt)
  const next = dayDiff(due, now) < 0 ? new Date(now) : new Date(due)
  next.setDate(next.getDate() + 1)
  next.setHours(due.getHours(), due.getMinutes(), 0, 0)
  return next.toISOString()
}

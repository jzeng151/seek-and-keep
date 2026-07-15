import type { Bucket, FollowUp, Job } from '../types'
import { bucketFor, formatHeroWhen, formatWhenShort, formatWhenText } from './dates'

export interface DecoratedFollowUp extends FollowUp {
  company: string
  role: string
  bucket: Bucket
  channelIcon: string
  primaryLabel: string
  whenText: string
  whenShort: string
  heroWhen: string
  whenChipStyle: string
  aria: string
}

function bucketColor(bucket: Bucket, dark: boolean): string {
  if (bucket === 'today') return dark ? '#F28B8B' : '#B0201A'
  if (bucket === 'soon') return dark ? '#E5B057' : '#8A5A0A'
  return 'var(--muted)'
}

/** Display-ready follow-up, joining the owning job and deriving the date bucket. */
export function decorateFollowUp(
  fu: FollowUp,
  job: Pick<Job, 'company' | 'role'> | undefined,
  now: Date | string,
  dark: boolean,
): DecoratedFollowUp {
  const company = job?.company || ''
  const role = job?.role || ''
  const bucket = bucketFor(fu.dueAt, now)
  const whenText = formatWhenText(fu.dueAt, now)
  return {
    ...fu,
    company,
    role,
    bucket,
    channelIcon: fu.channel === 'text' ? '💬' : '✉',
    primaryLabel: fu.channel === 'text' ? 'Send text now' : 'Send email now',
    whenText,
    whenShort: formatWhenShort(fu.dueAt, now),
    heroWhen: formatHeroWhen(fu.dueAt, now),
    whenChipStyle: `color:${bucketColor(bucket, dark)}`,
    aria: `${fu.action} · ${company} · ${whenText}`,
  }
}

/** Sort by due date ascending; the first is the hero "NEXT UP". */
export function sortFollowUps(fus: FollowUp[]): FollowUp[] {
  return [...fus].sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
}

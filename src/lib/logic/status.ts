import type { Status } from '../types'

export interface StatusMeta {
  color: string
  bg: string
  dcolor: string
  dbg: string
}

// Verbatim from the design's DCLogic.STATUS map.
export const STATUS: Record<Status, StatusMeta> = {
  Saved: { color: '#5C5C64', bg: '#EAEAE3', dcolor: '#B8B8C0', dbg: '#2A2A30' },
  Applied: { color: '#8A6410', bg: '#FBF1DC', dcolor: '#E5B057', dbg: '#362A12' },
  'Phone screen': { color: '#0B6377', bg: '#DEF0F4', dcolor: '#63C8E0', dbg: '#123039' },
  Interview: { color: '#6320C9', bg: '#EEE7FB', dcolor: '#C6ABF7', dbg: '#271C46' },
  Offer: { color: '#137038', bg: '#DFF2E6', dcolor: '#6ED493', dbg: '#123320' },
  Accepted: { color: '#136030', bg: '#DDEEE1', dcolor: '#6ED493', dbg: '#123320' },
  Rejected: { color: '#A5271C', bg: '#F8E1E1', dcolor: '#F28B8B', dbg: '#3A1618' },
  Ghosted: { color: '#5C5C64', bg: '#EAEAE3', dcolor: '#A6A6AE', dbg: '#2A2A30' },
}

/** Inline style for a status badge, light or dark. */
export function statusStyle(status: Status, dark: boolean): string {
  const st = STATUS[status] ?? STATUS.Saved
  return dark ? `color:${st.dcolor};background:${st.dbg}` : `color:${st.color};background:${st.bg}`
}

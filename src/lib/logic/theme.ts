import { DEFAULT_CONFIG } from '../types'

export interface Theme {
  accent: string
  ink: string
  dark: boolean
}

/** Relative luminance of a #rrggbb color (0..1). */
export function hexLum(hex: string): number {
  const h = (hex || '#000').replace('#', '')
  const r = parseInt(h.slice(0, 2), 16) / 255
  const g = parseInt(h.slice(2, 4), 16) / 255
  const b = parseInt(h.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Resolve the effective accent + its ink color.
 * Use the tour's sunrise and night button pairs for the default palette.
 * Custom accents retain their light/dark fallback.
 */
export function computeTheme(accent: string, dark: boolean): Theme {
  if (accent === DEFAULT_CONFIG.accent) {
    return dark ? { accent: '#f3b587', ink: '#132236', dark } : { accent, ink: '#fff6e5', dark }
  }
  const base = accent ?? '#17171A'
  const eff = dark && hexLum(base) < 0.28 ? '#EDEDEB' : base
  const ink = hexLum(eff) > 0.6 ? '#17171A' : '#ffffff'
  return { accent: eff, ink, dark }
}

// Keep the dashboard colors scoped to the signed-in workspace.
export const DARK_PALETTE =
  'color-scheme:dark;--bg:#142338;--surface:#1c2c42;--surface-2:#22344a;--horizon:#22344a;' +
  '--chip:#2b4058;--ink:#ede6d9;--ink-2:#d5dce4;--muted:#c2cddb;--faint:#b8c8da;' +
  '--border:#41546a;--border-2:#879ab1;--hairline:#374b63;--link:#f3b587;--focus:#a0dbe6;' +
  '--danger:#ffa99e;--rust:#f3b587;'

/** Full inline `style` var block for the app root, given a resolved theme. */
export function themeVars(theme: Theme): string {
  const palette = theme.dark ? DARK_PALETTE : ''
  return `${palette}--accent:${theme.accent};--accent-ink:${theme.ink}`
}

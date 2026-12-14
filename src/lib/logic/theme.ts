// Accent-driven theming, ported from the design's hexLum()/theme() and renderVals().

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
 * In dark mode a very dark accent is lifted to a near-white so it stays visible.
 * Ink is black on light accents, white on dark ones.
 */
export function computeTheme(accent: string, dark: boolean): Theme {
  const base = accent ?? '#17171A'
  const eff = dark && hexLum(base) < 0.28 ? '#EDEDEB' : base
  const ink = hexLum(eff) > 0.6 ? '#17171A' : '#ffffff'
  return { accent: eff, ink, dark }
}

// Keep the dashboard colors scoped to the signed-in workspace.
export const DARK_PALETTE =
  'color-scheme:dark;--bg:#071326;--header-bg:#09172c;--surface:#101f38;--surface-2:#152743;' +
  '--chip:#21334c;--ink:#fff7e9;--ink-2:#e0e9f5;--muted:#cad7e8;--faint:#aebed5;' +
  '--border:#344765;--border-2:#7084a4;--hairline:#2a3c57;--link:#ffc092;--focus:#8cdce5;' +
  '--danger:#ffa297;--rust:#ffc092;'

/** Full inline `style` var block for the app root, given a resolved theme. */
export function themeVars(theme: Theme): string {
  const palette = theme.dark ? DARK_PALETTE : ''
  return `${palette}--accent:${theme.accent};--accent-ink:${theme.ink}`
}

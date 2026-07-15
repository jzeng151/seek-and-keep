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

// Dark palette override (design's `palette` string in renderVals).
export const DARK_PALETTE =
  '--bg:#111113;--header-bg:rgba(17,17,19,.9);--surface:#1C1C1F;--surface-2:#232327;' +
  '--chip:#27272C;--ink:#F3F3F1;--ink-2:#D8D8DC;--muted:#AEAEB6;--faint:#9A9AA2;' +
  '--faint-2:#8A8A92;--border:#33333A;--border-2:#3E3E45;--hairline:#2A2A31;' +
  '--link:#7FA8FF;--focus:#7FA8FF;--danger:#F28B8B;--c-amber:#E5B057;--c-violet:#C6ABF7;' +
  '--c-green:#6ED493;--c-red:#F28B8B;--brand:#7FA8FF;'

/** Full inline `style` var block for the app root, given a resolved theme. */
export function themeVars(theme: Theme): string {
  const palette = theme.dark ? DARK_PALETTE : ''
  return `${palette}--accent:${theme.accent};--accent-ink:${theme.ink}`
}

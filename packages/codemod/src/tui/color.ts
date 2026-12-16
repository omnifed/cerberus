/**
 * Colors for the TUI. The design is 24-bit (Acheron dark tokens). Terminals
 * that can't show 24-bit color get the nearest xterm 256 color, and the rest
 * get one of the 16 ANSI colors, picked by lightness and warmth so the amber
 * ramp stays amber and the primary panel border stays brighter than the rest.
 */
import { clamp } from './math'

export type ColorDepth = 'truecolor' | 'ansi256' | 'ansi16'
export type Rgb = readonly [number, number, number]

export const hexToRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]

export const rgbToHex = (rgb: Rgb): string =>
  `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/** `a` blended toward `b` by `k` (clamped to 0–1). */
export function mix(a: string, b: string, k: number): string {
  const from = hexToRgb(a)
  const to = hexToRgb(b)
  const t = clamp(k)
  const at = (i: number) => from[i] + (to[i] - from[i]) * t
  return rgbToHex([at(0), at(1), at(2)])
}

/** `TERM` values of terminals that show 24-bit color. */
const TRUECOLOR_TERMS =
  /^(xterm-(kitty|ghostty)|alacritty|foot|wezterm|contour)/
const TRUECOLOR_PROGRAMS = new Set([
  'iTerm.app',
  'vscode',
  'WezTerm',
  'ghostty',
  'Hyper',
  'Tabby',
  'WarpTerminal',
])

/**
 * How many colors the terminal shows, from the environment. `FORCE_COLOR`
 * (1, 2 or 3, as in chalk) wins; then `COLORTERM`, the terminal program and
 * `TERM`. Windows 10 and newer consoles show 24-bit color.
 */
export function detectColorDepth(
  env: Record<string, string | undefined>,
  platform: string = process.platform,
): ColorDepth {
  const force = env.FORCE_COLOR
  if (force === '3') return 'truecolor'
  if (force === '2') return 'ansi256'
  if (force === '1' || force === 'true' || force === '') return 'ansi16'

  const colorterm = env.COLORTERM?.toLowerCase()
  if (colorterm === 'truecolor' || colorterm === '24bit') return 'truecolor'
  if (env.WT_SESSION) return 'truecolor'
  const program = env.TERM_PROGRAM
  if (program && TRUECOLOR_PROGRAMS.has(program)) return 'truecolor'

  const term = env.TERM?.toLowerCase() ?? ''
  if (TRUECOLOR_TERMS.test(term) || /-(direct|truecolor|24bit)$/.test(term)) {
    return 'truecolor'
  }
  if (/-256(colou?r)?$/.test(term) || program === 'Apple_Terminal') {
    return 'ansi256'
  }
  if (platform === 'win32') return 'truecolor'
  return 'ansi16'
}

// --- 256 colors ------------------------------------------------------------

const CUBE = [0, 95, 135, 175, 215, 255]
const distance = (a: Rgb, b: Rgb) => {
  // Weighted for how the eye sees it (a cheap "redmean" approximation)
  const r = (a[0] + b[0]) / 2
  const dr = a[0] - b[0]
  const dg = a[1] - b[1]
  const db = a[2] - b[2]
  return (2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db
}
const nearestCube = (v: number) => {
  let best = 0
  for (let i = 1; i < CUBE.length; i++) {
    if (Math.abs(CUBE[i] - v) < Math.abs(CUBE[best] - v)) best = i
  }
  return best
}

/** The nearest xterm 256 color: the 6×6×6 cube or the 24-step gray ramp. */
export function toAnsi256(hex: string): number {
  const rgb = hexToRgb(hex)
  const [r, g, b] = rgb.map(nearestCube)
  const cube: Rgb = [CUBE[r], CUBE[g], CUBE[b]]
  const average = (rgb[0] + rgb[1] + rgb[2]) / 3
  const step = clamp(Math.round((average - 8) / 10), 0, 23)
  const gray: Rgb = [8 + step * 10, 8 + step * 10, 8 + step * 10]
  return distance(rgb, gray) < distance(rgb, cube)
    ? 232 + step
    : 16 + 36 * r + 6 * g + b
}

// --- 16 colors -------------------------------------------------------------

/** SGR foreground codes for the 16 colors the TUI uses. */
export const ANSI16 = {
  black: 30,
  yellow: 33,
  white: 37,
  gray: 90,
  brightYellow: 93,
  brightWhite: 97,
} as const

/**
 * One of the 16 ANSI colors. Their real values depend on the terminal's
 * theme, so this picks by role rather than by distance: warm colors are
 * yellow (bright when light, gray when dark), neutrals step from black to
 * bright white.
 */
export function toAnsi16(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lightness = (max + min) / 2
  const saturation =
    max === min ? 0 : (max - min) / (1 - Math.abs(2 * lightness - 1))
  const warm = saturation > 0.3 && r >= g && g >= b
  if (warm && lightness >= 0.33) {
    return lightness >= 0.62 ? ANSI16.brightYellow : ANSI16.yellow
  }
  if (lightness >= 0.9) return ANSI16.brightWhite
  if (lightness >= 0.6) return ANSI16.white
  if (lightness >= 0.16) return ANSI16.gray
  return ANSI16.black
}

/** The SGR parameters that set a foreground or background color. */
export function colorCode(
  hex: string,
  depth: ColorDepth,
  layer: 'fg' | 'bg' = 'fg',
): string | null {
  if (depth === 'truecolor') {
    const [r, g, b] = hexToRgb(hex)
    return `${layer === 'fg' ? 38 : 48};2;${r};${g};${b}`
  }
  if (depth === 'ansi256') {
    return `${layer === 'fg' ? 38 : 48};5;${toAnsi256(hex)}`
  }
  const code = toAnsi16(hex)
  if (layer === 'fg') return String(code)
  // A dark background tint is lost at 16 colors: the terminal's black or
  // gray would be louder than the design. The row keeps its other marks.
  return code === ANSI16.black || code === ANSI16.gray
    ? null
    : String(code + 10)
}

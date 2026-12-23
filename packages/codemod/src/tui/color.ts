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

// --- Blending --------------------------------------------------------------

type Lab = readonly [number, number, number]

const toLinear = (v: number) => {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const fromLinear = (v: number) =>
  255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)

function toOklab(hex: string): Lab {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function fromOklab([L, A, B]: Lab): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return rgbToHex([
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ])
}

/** Frames blend the same few colors thousands of times. */
const LABS = new Map<string, Lab>()
const CACHE_MAX = 4096
function oklab(hex: string): Lab {
  let lab = LABS.get(hex)
  if (!lab) {
    lab = toOklab(hex)
    if (LABS.size >= CACHE_MAX) LABS.clear()
    LABS.set(hex, lab)
  }
  return lab
}

const between = (from: Rgb | Lab, to: Rgb | Lab, k: number): Rgb => [
  from[0] + (to[0] - from[0]) * k,
  from[1] + (to[1] - from[1]) * k,
  from[2] + (to[2] - from[2]) * k,
]

/**
 * `a` blended toward `b` by `k` (clamped to 0–1), in OKLab: equal steps look
 * equal, so a ramp from amber to near-black keeps its color on the way down.
 */
export function mix(a: string, b: string, k: number): string {
  if (k <= 0 || a === b) return a
  if (k >= 1) return b
  return fromOklab(between(oklab(a), oklab(b), k))
}

/**
 * The same in sRGB, as a browser draws a CSS gradient. Only for drawings of
 * real styles, which have to match what the app shows.
 */
export const mixSrgb = (a: string, b: string, k: number): string =>
  rgbToHex(between(hexToRgb(a), hexToRgb(b), clamp(k)))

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

/** The colors every 256-color terminal agrees on, 16 to 255, in OKLab. */
const XTERM: Lab[] = Array.from({ length: 240 }, (_, i) => {
  const gray = 8 + (i - 216) * 10
  return oklab(
    rgbToHex(
      i < 216
        ? [CUBE[Math.floor(i / 36)], CUBE[Math.floor(i / 6) % 6], CUBE[i % 6]]
        : [gray, gray, gray],
    ),
  )
})
/** A wrong hue shows more than a wrong lightness, on a palette this coarse. */
const HUE = 1.5
const NEAREST = new Map<string, number>()

/**
 * The xterm 256 color that looks nearest: the 6×6×6 cube or the 24-step gray
 * ramp. Compared in OKLab, so a dark amber stays amber and doesn't turn pink.
 */
export function toAnsi256(hex: string): number {
  let code = NEAREST.get(hex)
  if (code === undefined) {
    const lab = oklab(hex)
    const far = XTERM.map((x) =>
      Math.hypot(x[0] - lab[0], HUE * (x[1] - lab[1]), HUE * (x[2] - lab[2])),
    )
    code = 16 + far.indexOf(Math.min(...far))
    if (NEAREST.size >= CACHE_MAX) NEAREST.clear()
    NEAREST.set(hex, code)
  }
  return code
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

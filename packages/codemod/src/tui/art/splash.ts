/**
 * The animated splash, composited on a braille dot canvas:
 *   back   ash and embers drifting up (full width)
 *   mid    the faceted logo (reveal, eye glow, snarl)
 *   front  the wordmark rising out of a glowing threshold, letter by letter
 *
 * Everything is a pure function of time: `splashFrame({ width, ms })`.
 */
import { mix } from '../color'
import type { Line } from '../line'
import { clamp, easeInOut, easeOut, easeOutBack, gauss, rng } from '../math'
import { DOT, renderLogo, type ArtCell } from './dots'
import { buildFacets } from './rig'
import { PALETTE_DIGITS, WORDMARK } from './wordmark'

const C = {
  bg: '#0e0d0c',
  ash0: '#292725',
  ash2: '#6a6764',
  e90: '#5e431e',
  e80: '#8e642d',
  e70: '#bd853c',
  e60: '#eca64b',
  e40: '#f4ca93',
  e20: '#fbeddb',
  hot: '#fffaf2',
  eyeIdle: '#f4ca93',
}

// --- Dot canvas ------------------------------------------------------------

class Canvas {
  readonly bits: Uint8Array
  readonly color: Array<string | null>
  /** The brightest dot in a cell picks its color */
  readonly lum: Float32Array

  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.bits = new Uint8Array(cols * rows)
    this.color = new Array<string | null>(cols * rows).fill(null)
    this.lum = new Float32Array(cols * rows)
  }

  plot(dotX: number, dotY: number, color: string, lum = 0.5) {
    const x = Math.round(dotX)
    const y = Math.round(dotY)
    if (x < 0 || y < 0 || x >= this.cols * 2 || y >= this.rows * 4) return
    const i = (y >> 2) * this.cols + (x >> 1)
    this.bits[i] |= DOT[y & 3][x & 1]
    if (lum >= this.lum[i]) {
      this.lum[i] = lum
      this.color[i] = color
    }
  }

  /** Overlay whole cells: art layers fully cover what is behind them */
  stamp(cells: ArtCell[][], col0: number, row0: number) {
    cells.forEach((line, r) =>
      line.forEach(([char, color], c) => {
        if (!color) return
        const cc = col0 + c
        const rr = row0 + r
        if (cc < 0 || rr < 0 || cc >= this.cols || rr >= this.rows) return
        const i = rr * this.cols + cc
        this.bits[i] = (char.codePointAt(0) as number) - 0x2800
        this.color[i] = color
        this.lum[i] = 9
      }),
    )
  }

  cells(): ArtCell[][] {
    return Array.from({ length: this.rows }, (_, r) =>
      Array.from({ length: this.cols }, (_, c): ArtCell => {
        const i = r * this.cols + c
        return this.bits[i]
          ? [String.fromCharCode(0x2800 + this.bits[i]), this.color[i]]
          : [' ', null]
      }),
    )
  }

  /** Rows of segments, one per run of a color */
  lines(): Line[] {
    return this.cells().map((cells) => {
      const line: Line = []
      for (const [char, color] of cells) {
        const fg = color ?? undefined
        const last = line[line.length - 1]
        if (last && last.fg === fg) last.text += char
        else line.push({ text: char, fg })
      }
      return line
    })
  }
}

// --- Logo, cached by pose ----------------------------------------------------

export const LOGO_COLS = 64
const logoCache = new Map<string, ArtCell[][]>()

function logoCells(snarl: number, shake: number, reveal: number) {
  const pose = Math.round(snarl * 12) / 12
  const shown = reveal >= 1 ? 1 : Math.round(reveal * 40) / 40
  const key = `${pose}|${shake}|${shown}`
  let cells = logoCache.get(key)
  if (!cells) {
    cells = renderLogo({
      cols: LOGO_COLS,
      facets: buildFacets({ snarl: pose, shake }),
      reveal: shown,
    })
    logoCache.set(key, cells)
  }
  return cells
}

// --- Wordmark as dots ----------------------------------------------------------

interface WordmarkDot {
  x: number
  y: number
  color: string
  face: boolean
}

let wordmark: { dots: WordmarkDot[]; cols: number; rows: number } | undefined

function wordmarkDots() {
  if (wordmark) return wordmark
  const dots: WordmarkDot[] = []
  WORDMARK.chars.forEach((chars, r) =>
    [...chars].forEach((char, c) => {
      const digit = WORDMARK.colors[r][c]
      if (digit === '.') return
      const color = WORDMARK.palette[PALETTE_DIGITS.indexOf(digit)]
      const bits = (char.codePointAt(0) as number) - 0x2800
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 2; i++) {
          if (bits & DOT[j][i]) {
            dots.push({
              x: c * 2 + i,
              y: r * 4 + j,
              color,
              face: WORDMARK.faces[r][c] === 'f',
            })
          }
        }
      }
    }),
  )
  wordmark = {
    dots,
    cols: [...WORDMARK.chars[0]].length,
    rows: WORDMARK.chars.length,
  }
  return wordmark
}

// --- Timeline ------------------------------------------------------------------

/** The splash timeline, in ms from launch. */
export const T = {
  logoReveal: [0, 900],
  riseStart: 650,
  riseStagger: 520,
  riseDur: 780,
  firstShine: 2500,
  shineEvery: 7000,
  shineDur: 900,
  firstSnarl: 3300,
} as const

/** When the center head snarls: first at 3.3s, then every 4–9s. */
export function makeSnarls(seed = 7): number[] {
  const random = rng(seed)
  const snarls: number[] = []
  let at = T.firstSnarl
  for (let i = 0; i < 64; i++) {
    snarls.push(at)
    at += 4000 + random() * 5000
  }
  return snarls
}

const SNARL_IN = 220
const SNARL_HOLD = 760
const SNARL_OUT = 420

/** The center head's pose: snarl (0–1) and a horizontal shake. */
export function snarlAt(ms: number, snarls: number[]) {
  let snarl = 0
  let shake = 0
  for (const start of snarls) {
    const d = ms - start
    if (d < 0) break
    if (d < SNARL_IN) snarl = easeOut(d / SNARL_IN)
    else if (d < SNARL_IN + SNARL_HOLD) {
      snarl = 1
      const held = d - SNARL_IN
      if (held < 360) shake = [3, -3, 2, -2, 1, -1][Math.floor(held / 60) % 6]
    } else if (d < SNARL_IN + SNARL_HOLD + SNARL_OUT) {
      snarl = 1 - easeInOut((d - SNARL_IN - SNARL_HOLD) / SNARL_OUT)
    }
  }
  return { snarl, shake }
}

// --- Particles -------------------------------------------------------------------

interface WordmarkBox {
  x0: number
  w: number
  yBase: number
}

function particles(cv: Canvas, ms: number, seed: number, box: WordmarkBox) {
  const DW = cv.cols * 2
  const DH = cv.rows * 4
  const r = rng(seed)
  const count = Math.round(cv.cols * 1.5)
  const intro = clamp((ms - 200) / 1400) // the field fades in at launch
  for (let i = 0; i < count; i++) {
    const ember = r() < 0.32
    const life = ember ? 2600 + r() * 2600 : 4200 + r() * 4200
    const phase = r() * life
    const age = ((ms + phase) % life) / life
    // Denser behind the logo: mostly a gaussian around the center, some anywhere
    const x0 = r() < 0.65 ? DW / 2 + gauss(r) * DW * 0.18 : r() * DW
    const y0 = DH * (0.55 + r() * 0.5)
    const rise = DH * (ember ? 0.75 + r() * 0.5 : 0.45 + r() * 0.4)
    const amp = 1.5 + r() * (ember ? 3 : 5)
    const f = 0.6 + r() * 1.4
    const ph = r() * 6.28
    const drift = (r() - 0.5) * 10
    const x = x0 + amp * Math.sin(ph + age * f * 6.28) + drift * age
    const y = y0 - rise * age
    const env = clamp(age / 0.12) * (1 - clamp((age - 0.55) / 0.45)) * intro
    if (env <= 0.02) continue
    if (ember) {
      const flick = 0.75 + 0.25 * Math.sin(ms / 70 + i * 3.1)
      const b = env * flick
      cv.plot(x, y, mix(C.e80, b > 0.7 ? C.e20 : C.e60, b), 0.4 + b * 0.5)
      // Hot embers carry a short fading trail below them
      if (b > 0.4)
        cv.plot(x - amp * 0.1, y + 1, mix(C.e90, C.e70, b * 0.8), 0.3)
      if (b > 0.7)
        cv.plot(x - amp * 0.2, y + 2, mix(C.ash0, C.e80, b * 0.7), 0.2)
    } else {
      cv.plot(
        x,
        y,
        mix(C.ash0, r() < 0.5 ? C.ash2 : C.e80, 0.35 + env * 0.65),
        env * 0.3,
      )
    }
  }
  // Burst: embers thrown up as the wordmark breaks the threshold
  const br = rng(seed + 99)
  for (let i = 0; i < 34; i++) {
    const t0 = T.riseStart + br() * (T.riseStagger + T.riseDur * 0.6)
    const life = 900 + br() * 900
    const age = (ms - t0) / life
    const bx0 = box.x0 * 2 + br() * box.w * 2
    const bxv = (br() - 0.5) * 8
    const rise = 14 + br() * 22
    if (age < 0 || age >= 1) continue
    const x = bx0 + bxv * age + Math.sin(age * 9 + i) * 1.5
    const y = box.yBase * 4 - rise * easeOut(age)
    const b = 1 - age
    cv.plot(x, y, mix(C.e80, C.hot, b), 0.5 + b)
  }
}

// --- Frame -----------------------------------------------------------------------

/** Rows of the full splash (logo and wordmark). */
export const SPLASH_ROWS = 28
/** Rows of the compact splash (wordmark only), for short windows. */
export const COMPACT_ROWS = 11

export interface SplashOptions {
  /** Columns: the ember field runs edge to edge. */
  width: number
  /** Milliseconds since launch. */
  ms: number
  seed?: number
  snarls?: number[]
  /** The finished splash with no particles and no snarl. */
  still?: boolean
  /** With the dog (full) or without (compact). */
  logo?: boolean
}

export function splashFrame({
  width,
  ms,
  seed = 7,
  snarls = makeSnarls(seed),
  still = false,
  logo = true,
}: SplashOptions): Line[] {
  const cv = new Canvas(width, logo ? SPLASH_ROWS : COMPACT_ROWS)
  const logoTop = 1
  const logoRows = logo ? logoCells(0, 0, 1).length : 0
  const wm = wordmarkDots()
  const wmTop = logo ? logoTop + logoRows + 1 : 3
  const wmLeft = Math.floor((width - wm.cols) / 2)
  const box = { x0: wmLeft, w: wm.cols, yBase: wmTop + wm.rows }

  if (!still) particles(cv, ms, seed, box)

  if (logo) {
    const reveal = still
      ? 1
      : easeOut((ms - T.logoReveal[0]) / (T.logoReveal[1] - T.logoReveal[0]))
    const { snarl, shake } = still
      ? { snarl: 0, shake: 0 }
      : snarlAt(ms, snarls)
    const breathe = 0.5 - 0.5 * Math.cos((ms / 2600) * Math.PI * 2)
    const glow = still ? 0.3 : Math.max(breathe * 0.55, snarl)
    const eye = mix(C.eyeIdle, C.hot, glow)
    const cells = logoCells(snarl, shake, reveal).map((line) =>
      line.map(([char, color, kind]): ArtCell => [
        char,
        color && (kind === 'eye' ? eye : color),
      ]),
    )
    cv.stamp(cells, Math.floor((width - LOGO_COLS) / 2), logoTop)
  }

  // The wordmark rises out of the threshold: dots shift up, clipped at the
  // bottom of its box
  const wcv = new Canvas(wm.cols, wm.rows)
  let shine = -1
  if (!still && ms >= T.firstShine) {
    const p = ((ms - T.firstShine) % T.shineEvery) / T.shineDur
    if (p <= 1) shine = -0.15 + p * 1.3
  }
  const heatAt: number[] = []
  for (const d of wm.dots) {
    const fx = d.x / (wm.cols * 2)
    const p = still ? 1 : (ms - T.riseStart - fx * T.riseStagger) / T.riseDur
    if (p <= 0) continue
    const lift = easeOutBack(p) // may overshoot a little, then settle
    const y = d.y + (1 - lift) * (wm.rows * 4 + 2)
    if (y >= wm.rows * 4) continue // still below the threshold
    const heat = clamp(1 - p) ** 1.4
    let color = mix(d.color, C.hot, heat * 0.9)
    if (d.face && shine >= 0) {
      const k = (fx - shine) / 0.07
      color = mix(color, C.hot, Math.exp(-k * k) * 0.85)
    }
    wcv.plot(d.x, y, color, d.face ? 2 : 1)
    const col = Math.floor(d.x / 2)
    heatAt[col] = Math.max(heatAt[col] ?? 0, heat)
  }
  cv.stamp(wcv.cells(), wmLeft, wmTop)

  // The threshold line glows where letters break through, then fades away
  if (!still) {
    const lineFade =
      1 - clamp((ms - (T.riseStart + T.riseStagger + T.riseDur + 200)) / 700)
    const appear = clamp((ms - T.riseStart + 250) / 250)
    if (lineFade > 0 && appear > 0) {
      const r = wmTop + wm.rows
      const pad = 6
      for (let c = -pad; c < wm.cols + pad; c++) {
        if (wmLeft + c < 0 || wmLeft + c >= width || r >= cv.rows) continue
        const edge = Math.min(1, Math.min(c + pad, wm.cols + pad - 1 - c) / pad)
        const h = c >= 0 && c < wm.cols ? (heatAt[c] ?? 0) : 0
        const color = mix(mix(C.bg, C.e90, edge * 0.9), C.e40, h)
        const i = r * width + wmLeft + c
        cv.bits[i] = 0x12 // ⠒
        cv.color[i] = mix(C.bg, color, Math.min(1, appear * lineFade))
      }
    }
  }
  return cv.lines()
}

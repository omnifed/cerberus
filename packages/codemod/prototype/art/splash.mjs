// The animated splash, composited on a braille dot canvas:
//   back   ash and embers drifting up (full width)
//   mid    the faceted logo (reveal, eye glow, snarl)
//   front  the wordmark rising out of a glowing threshold, letter by letter
// Everything is a pure function of time: splashFrame({ width, ms }).
import { renderLogo } from './dots.mjs'
import { buildFacets } from './rig.mjs'
import { readFileSync } from 'node:fs'

const DOT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
]
const hex = (h) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16))
const toHex = (a) =>
  '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const mix = (a, b, k) => {
  k = Math.max(0, Math.min(1, k))
  const A = hex(a),
    B = hex(b)
  return toHex(A.map((v, i) => v + (B[i] - v) * k))
}
const sgr = (c) => {
  const [r, g, b] = hex(c)
  return `\x1b[38;2;${r};${g};${b}m`
}
const clamp = (v) => Math.max(0, Math.min(1, v))
const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3)
const easeInOut = (k) => {
  k = clamp(k)
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
}
const easeOutBack = (k) => {
  k = clamp(k)
  const c1 = 1.25,
    c3 = c1 + 1
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2)
}

const C = {
  bg: '#0e0d0c',
  ash0: '#292725',
  ash1: '#44413e',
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

// --- Dot canvas ----------------------------------------------------------
class Canvas {
  constructor(cols, rows) {
    this.cols = cols
    this.rows = rows
    this.bits = new Uint8Array(cols * rows)
    this.col = new Array(cols * rows).fill(null)
    this.lum = new Float32Array(cols * rows) // brightest dot wins the cell color
  }
  plot(x, y, color, lum = 0.5) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.cols * 2 || y >= this.rows * 4) return
    const c = x >> 1,
      r = y >> 2,
      i = r * this.cols + c
    this.bits[i] |= DOT[y & 3][x & 1]
    if (lum >= this.lum[i]) {
      this.lum[i] = lum
      this.col[i] = color
    }
  }
  /** Overlay whole cells (art layers fully cover what is behind them) */
  stamp(cells, c0, r0) {
    cells.forEach((line, r) =>
      line.forEach(([ch, color], c) => {
        if (!color) return
        const cc = c0 + c,
          rr = r0 + r
        if (cc < 0 || rr < 0 || cc >= this.cols || rr >= this.rows) return
        const i = rr * this.cols + cc
        this.bits[i] = ch.codePointAt(0) - 0x2800
        this.col[i] = color
        this.lum[i] = 9
      }),
    )
  }
  ansi() {
    const out = []
    for (let r = 0; r < this.rows; r++) {
      let s = ''
      for (let c = 0; c < this.cols; c++) {
        const i = r * this.cols + c
        s += this.bits[i]
          ? sgr(this.col[i]) + String.fromCharCode(0x2800 + this.bits[i])
          : ' '
      }
      out.push(s + '\x1b[0m')
    }
    return out
  }
}

// --- Seeded randomness -----------------------------------------------------
function rng(seed) {
  let s = seed % 2147483647 || 1
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const gauss = (r) => {
  let u = 0,
    v = 0
  while (!u) u = r()
  while (!v) v = r()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// --- Logo, cached by pose --------------------------------------------------
const LOGO_COLS = 64
const logoCache = new Map()
function logoCells(snarl, shake, reveal) {
  const q = Math.round(snarl * 12) / 12,
    rv = reveal >= 1 ? 1 : Math.round(reveal * 40) / 40
  const key = `${q}|${shake}|${rv}`
  if (!logoCache.has(key))
    logoCache.set(
      key,
      renderLogo({
        cols: LOGO_COLS,
        facets: buildFacets({ snarl: q, shake }),
        reveal: rv,
      }),
    )
  return logoCache.get(key)
}

// --- Wordmark as dots --------------------------------------------------------
let WM
function wordmarkDots() {
  if (WM) return WM
  // Baked by `node art/wordmark.mjs` (Poppins ExtraBold, rows 4, depth 5)
  const cells = JSON.parse(
    readFileSync(new URL('./wordmark.json', import.meta.url), 'utf8'),
  )
  const dots = []
  cells.forEach((line, r) =>
    line.forEach(([ch, color, kind], c) => {
      if (!color) return
      const b = ch.codePointAt(0) - 0x2800
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 2; i++)
          if (b & DOT[j][i])
            dots.push({
              x: c * 2 + i,
              y: r * 4 + j,
              color,
              face: kind === 'face',
            })
    }),
  )
  WM = { dots, cols: cells[0].length, rows: cells.length }
  return WM
}

// --- Timeline ----------------------------------------------------------------
export const T = {
  logoReveal: [0, 900],
  riseStart: 650,
  riseStagger: 520,
  riseDur: 780,
  firstShine: 2500,
  shineEvery: 7000,
  shineDur: 900,
  firstSnarl: 3300,
}

export function makeSnarls(seed = 7) {
  const r = rng(seed)
  const s = []
  let t = T.firstSnarl
  for (let i = 0; i < 64; i++) {
    s.push(t)
    t += 4000 + r() * 5000
  }
  return s
}
function snarlAt(ms, snarls) {
  const IN = 220,
    HOLD = 760,
    OUT = 420
  let snarl = 0,
    shake = 0
  for (const s0 of snarls) {
    const d = ms - s0
    if (d < 0) break
    if (d < IN) snarl = easeOut(d / IN)
    else if (d < IN + HOLD) {
      snarl = 1
      const h = d - IN
      if (h < 360) shake = [3, -3, 2, -2, 1, -1][Math.floor(h / 60) % 6]
    } else if (d < IN + HOLD + OUT) snarl = 1 - easeInOut((d - IN - HOLD) / OUT)
  }
  return { snarl, shake }
}

// --- Particles -----------------------------------------------------------------
function particles(cv, ms, seed, wmBox) {
  const DW = cv.cols * 2,
    DH = cv.rows * 4
  const r = rng(seed)
  const N = Math.round(cv.cols * 1.5)
  const intro = clamp((ms - 200) / 1400) // the field fades in at launch
  for (let i = 0; i < N; i++) {
    const ember = r() < 0.32
    const P = ember ? 2600 + r() * 2600 : 4200 + r() * 4200 // lifetime (ms)
    const phase = r() * P
    const age = ((ms + phase) % P) / P
    // Denser behind the logo: mostly a gaussian around the center, some anywhere
    const x0 = r() < 0.65 ? DW / 2 + gauss(r) * DW * 0.18 : r() * DW
    const y0 = DH * (0.55 + r() * 0.5)
    const rise = DH * (ember ? 0.75 + r() * 0.5 : 0.45 + r() * 0.4)
    const amp = 1.5 + r() * (ember ? 3 : 5),
      f = 0.6 + r() * 1.4,
      ph = r() * 6.28,
      drift = (r() - 0.5) * 10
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
    const bx0 = wmBox.x0 * 2 + br() * wmBox.w * 2
    const bxv = (br() - 0.5) * 8,
      rise = 14 + br() * 22
    if (age < 0 || age >= 1) continue
    const x = bx0 + bxv * age + Math.sin(age * 9 + i) * 1.5
    const y = wmBox.yBase * 4 - rise * easeOut(age)
    const b = 1 - age
    cv.plot(x, y, mix(C.e80, C.hot, b), 0.5 + b)
  }
}

// --- Frame -------------------------------------------------------------------
export const SPLASH_ROWS = 28

export const COMPACT_ROWS = 11
export function splashFrame({
  width,
  ms,
  seed = 7,
  snarls = makeSnarls(seed),
  still = false,
  logo = true,
}) {
  const cv = new Canvas(width, logo ? SPLASH_ROWS : COMPACT_ROWS)
  const logoTop = 1
  const logoRows = logo ? logoCells(0, 0, 1).length : 0
  const wm = wordmarkDots()
  const wmTop = logo ? logoTop + logoRows + 1 : 3
  const wmLeft = Math.floor((width - wm.cols) / 2)
  const wmBox = { x0: wmLeft, w: wm.cols, yBase: wmTop + wm.rows }

  if (!still) particles(cv, ms, seed, wmBox)

  // Logo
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
      line.map(([ch, col, kind]) => [ch, col && (kind === 'eye' ? eye : col)]),
    )
    cv.stamp(cells, Math.floor((width - LOGO_COLS) / 2), logoTop)
  }

  // Wordmark rising out of the threshold: dots shift up, clipped at the box bottom
  const wcv = new Canvas(wm.cols, wm.rows)
  const shine =
    still || ms < T.firstShine
      ? -1
      : (() => {
          const p = ((ms - T.firstShine) % T.shineEvery) / T.shineDur
          return p <= 1 ? -0.15 + p * 1.3 : -1
        })()
  const heatAt = []
  for (const d of wm.dots) {
    const fx = d.x / (wm.cols * 2)
    const p = still ? 1 : (ms - T.riseStart - fx * T.riseStagger) / T.riseDur
    if (p <= 0) continue
    const lift = easeOutBack(p) // may overshoot a little, then settle
    const dy = (1 - lift) * (wm.rows * 4 + 2)
    const y = d.y + dy
    if (y >= wm.rows * 4) continue // still below the threshold
    const heat = clamp(1 - p) ** 1.4
    let col = mix(d.color, C.hot, heat * 0.9)
    if (d.face && shine >= 0) {
      const k = (fx - shine) / 0.07
      col = mix(col, C.hot, Math.exp(-k * k) * 0.85)
    }
    wcv.plot(d.x, y, col, d.face ? 2 : 1)
    heatAt[Math.floor(d.x / 2)] = Math.max(
      heatAt[Math.floor(d.x / 2)] ?? 0,
      heat,
    )
  }
  const wcells = []
  for (let r = 0; r < wm.rows; r++) {
    const line = []
    for (let c = 0; c < wm.cols; c++) {
      const i = r * wm.cols + c
      line.push(
        wcv.bits[i]
          ? [String.fromCharCode(0x2800 + wcv.bits[i]), wcv.col[i]]
          : [' ', null],
      )
    }
    wcells.push(line)
  }
  cv.stamp(wcells, wmLeft, wmTop)

  // Threshold line: glows where letters break through, then fades away
  if (!still) {
    const lineFade =
      1 - clamp((ms - (T.riseStart + T.riseStagger + T.riseDur + 200)) / 700)
    const appear = clamp((ms - T.riseStart + 250) / 250)
    if (lineFade > 0 && appear > 0) {
      const r = wmTop + wm.rows
      const pad = 6
      for (let c = -pad; c < wm.cols + pad; c++) {
        const edge = Math.min(1, Math.min(c + pad, wm.cols + pad - 1 - c) / pad)
        const h = c >= 0 && c < wm.cols ? (heatAt[c] ?? 0) : 0
        const col = mix(mix(C.bg, C.e90, edge * 0.9), C.e40, h)
        const i = r * width + wmLeft + c
        if (wmLeft + c < 0 || wmLeft + c >= width || r >= cv.rows) continue
        const k = Math.min(1, appear * lineFade)
        cv.bits[i] = 0x12 // ⠒
        cv.col[i] = mix(C.bg, col, k)
      }
    }
  }
  return cv.ansi()
}

/**
 * Draws the faceted logo straight onto a braille canvas (2×4 dots per cell):
 * visible facet edges become exact one-dot lines, facet interiors an ordered
 * dither whose density follows the facet's light, and each cell gets a color
 * from the monochrome Acheron amber ramp.
 */
import { mix as mixHex } from '../color'
import { buildFacets, type Facet, type Point } from './rig'

/** A braille character, its color (`null` when blank) and what it shows. */
export type ArtCell = [char: string, color: string | null, kind?: 'eye']

type Stops = Array<[at: number, color: string]>

/** Acheron amber ramp (neutral.90 → brand.10) */
const amber: Stops = [
  [0.0, '#1b1a19'], // neutral.90
  [0.18, '#5e431e'], // brand.90
  [0.38, '#8e642d'], // brand.80
  [0.56, '#bd853c'], // brand.70
  [0.72, '#eca64b'], // brand.60
  [0.86, '#f4ca93'], // brand.40
  [1.0, '#fdf6ed'], // brand.10
]

export const BAYER8 = (() => {
  let m = [
    [0, 2],
    [3, 1],
  ]
  for (let n = 2; n < 8; n *= 2) {
    const next: number[][] = Array.from({ length: n * 2 }, () =>
      Array(n * 2).fill(0),
    )
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4
        next[y][x] = v
        next[y][x + n] = v + 2
        next[y + n][x] = v + 3
        next[y + n][x + n] = v + 1
      }
    m = next
  }
  return m.map((r) => r.map((v) => (v + 0.5) / 64))
})()
/** The bit of each dot in a braille cell, by [row][column]. */
export const DOT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
]

function inside([x, y]: Point, pts: Point[]) {
  let c = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** The ramp's color at `t` (0–1). */
function ramp(stops: Stops, value: number): string {
  const t = Math.max(0, Math.min(1, value))
  let i = 1
  while (i < stops.length - 1 && t > stops[i][0]) i++
  const [t0, a] = stops[i - 1]
  const [t1, b] = stops[i]
  return mixHex(a, b, (t - t0) / (t1 - t0))
}

/** Stable per-dot noise for the reveal */
const noise = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return h - Math.floor(h)
}

export interface LogoOptions {
  facets?: Facet[]
  cols?: number
  /** Crop: x, y, w, h in SVG units (fixed, so frames never jump) */
  view?: [number, number, number, number]
  /** Interior dot density for a facet's light */
  fill?: (v: number) => number
  /** Facets at or above this light are solid (eyes, fangs) */
  solidAt?: number
  /** Side heads and chest fade out between these y (SVG units) */
  fade?: [number, number]
  /** 0–1: the launch reveal; dots appear from the center outward */
  reveal?: number
  stops?: Stops
}

/** The logo as rows of braille cells. */
export function renderLogo({
  facets: F = buildFacets(),
  cols = 64,
  view = [0, 6, 600, 348],
  fill = (v) => 0.02 + 0.72 * Math.pow(v, 1.8),
  solidAt = 0.95,
  fade = [240, 296],
  reveal = 1,
  stops = amber,
}: LogoOptions = {}): ArtCell[][] {
  const [vx, vy, vw, vh] = view
  const DW = cols * 2
  const scale = vw / DW
  const DH = Math.floor(vh / scale / 4) * 4
  const rows = DH / 4
  const id = new Int16Array(DW * DH).fill(-1)
  const bb = F.map(({ pts }) => [
    Math.min(...pts.map((p) => p[0])),
    Math.min(...pts.map((p) => p[1])),
    Math.max(...pts.map((p) => p[0])),
    Math.max(...pts.map((p) => p[1])),
  ])
  for (let y = 0; y < DH; y++)
    for (let x = 0; x < DW; x++) {
      const p: Point = [vx + (x + 0.5) * scale, vy + (y + 0.5) * scale]
      for (let f = F.length - 1; f >= 0; f--) {
        const b = bb[f]
        if (p[0] < b[0] || p[0] > b[2] || p[1] < b[1] || p[1] > b[3]) continue
        if (inside(p, F[f].pts)) {
          id[y * DW + x] = f
          break
        }
      }
    }
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= DW || y >= DH ? -1 : id[y * DW + x]
  const fadeAt = (f: number, y: number) => {
    if (F[f].group === 'center') return 1
    const sy = vy + y * scale
    return sy < fade[0]
      ? 1
      : Math.max(0, 1 - (sy - fade[0]) / (fade[1] - fade[0]))
  }
  const shown = (x: number, y: number) => {
    if (reveal >= 1) return true
    const d = Math.hypot((x - DW / 2) / DW, (y - DH * 0.45) / DH) // 0 center … ~0.7 corners
    return noise(x, y) * 0.35 + d * 0.9 < reveal * 1.25
  }

  const lines: ArtCell[][] = []
  for (let r = 0; r < rows; r++) {
    const line: ArtCell[] = []
    for (let c = 0; c < cols; c++) {
      let bits = 0,
        edgeV = -1,
        sumV = 0,
        n = 0,
        eye = false,
        minFade = 1
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 2; i++) {
          const x = c * 2 + i,
            y = r * 4 + j,
            f = at(x, y)
          if (f < 0) continue
          const fd = fadeAt(f, y)
          minFade = Math.min(minFade, fd)
          const v = F[f].v * fd
          sumV += v
          n++
          const g = F[f].group
          const other = (q: number) => q < 0 || F[q].group !== g
          const nb = [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)]
          const isEdge = nb.some(other) && !(F[f].v < 0.05)
          const isSeam = !isEdge && nb.some((q) => q !== f)
          const solid = F[f].v >= solidAt
          const lit =
            solid ||
            (isEdge && fd > 0.3) ||
            (isSeam && fill(v) * 1.6 > BAYER8[y % 8][x % 8]) ||
            fill(v) > BAYER8[y % 8][x % 8]
          if (lit && shown(x, y)) bits |= DOT[j][i]
          if (solid) {
            edgeV = Math.max(edgeV, 1.2)
            if (F[f].kind === 'eye') eye = true
          } else if (isEdge) edgeV = Math.max(edgeV, v)
        }
      const base = n ? sumV / n : 0
      const pop = bits.toString(2).replace(/0/g, '').length
      if (edgeV < 0 && pop <= 1 && minFade < 0.6) bits = 0
      if (!bits) {
        line.push([' ', null])
        continue
      }
      const t =
        edgeV > 1
          ? 1
          : edgeV >= 0
            ? Math.min(0.86, Math.max(base, edgeV) * 0.7 + 0.22)
            : Math.min(0.78, 0.1 + base * 0.72)
      line.push(
        eye
          ? [String.fromCharCode(0x2800 + bits), ramp(stops, t), 'eye']
          : [String.fromCharCode(0x2800 + bits), ramp(stops, t)],
      )
    }
    lines.push(line)
  }
  return lines
}

/**
 * A braille dot canvas: 2 × 4 dots per cell, one color per cell, and light
 * behind the dots. The art layers draw on one canvas, back to front.
 */
import { mix } from '../color'
import type { Line } from '../line'
import { clamp } from '../math'
import { DOT, type ArtCell } from './dots'

/** A soft light behind the art. Positions and sizes are in dots. */
export interface Light {
  x: number
  y: number
  /** How far it reaches: sideways, up, and down (`up` when left out). */
  rx: number
  up: number
  down?: number
  /** How much of the light's color shows at its center, 0–1. */
  strength: number
  /** How it falls off: 1 evenly (a lamp), 2 with a long faint edge (a haze). */
  fall?: number
}

/** A canvas's light: its color, and the page it falls on. */
export interface Glow {
  color: string
  page: string
}

/**
 * Light shows in steps this big: runs of cells share a background, so a frame
 * stays small, and a step is too small to see as a band.
 */
const STEP = 0.01
/** Less light than this is off: the faintest tint is only a dirty page. */
const FAINTEST = 0.015

export class Canvas {
  readonly bits: Uint8Array
  readonly color: Array<string | null>
  /** The brightest dot in a cell picks its color */
  readonly lum: Float32Array
  /** How much light is behind each cell, 0–1 */
  readonly light: Float32Array

  constructor(
    readonly cols: number,
    readonly rows: number,
    readonly glow?: Glow,
  ) {
    this.bits = new Uint8Array(cols * rows)
    this.color = new Array<string | null>(cols * rows).fill(null)
    this.lum = new Float32Array(cols * rows)
    this.light = new Float32Array(cols * rows)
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

  /**
   * Shine a light behind the dots: strongest at its center, nothing at its
   * edge. It only tints backgrounds, so the dots stay the brightest thing.
   */
  shine({ x, y, rx, up, down = up, strength, fall = 1 }: Light) {
    const from = Math.max(0, Math.floor((y - up) / 4))
    const to = Math.min(this.rows - 1, Math.floor((y + down) / 4))
    const left = Math.max(0, Math.floor((x - rx) / 2))
    const right = Math.min(this.cols - 1, Math.floor((x + rx) / 2))
    for (let r = from; r <= to; r++) {
      const dy = r * 4 + 2 - y
      const v = dy / (dy < 0 ? up : down)
      for (let c = left; c <= right; c++) {
        const away = Math.hypot((c * 2 + 1 - x) / rx, v)
        if (away >= 1) continue
        this.light[r * this.cols + c] += strength * (1 - away) ** fall
      }
    }
  }

  /** The tint behind cell `i`, if light reaches it. */
  private tint(i: number): string | undefined {
    const light = this.light[i]
    if (!this.glow || light < FAINTEST) return undefined
    const { page, color } = this.glow
    return mix(page, color, clamp(Math.round(light / STEP) * STEP))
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

  /** Rows of segments, one per run of a color and a tint */
  lines(): Line[] {
    return this.cells().map((cells, r) => {
      const line: Line = []
      cells.forEach(([char, color], c) => {
        const fg = color ?? undefined
        const bg = this.tint(r * this.cols + c)
        const last = line.at(-1)
        if (last && last.fg === fg && last.bg === bg) last.text += char
        else line.push({ text: char, fg, ...(bg ? { bg } : {}) })
      })
      return line
    })
  }
}

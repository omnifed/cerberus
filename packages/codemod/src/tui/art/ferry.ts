/**
 * The ferry on the waiting screens (#2897): it rides on top of the thick
 * progress bar, with its bow at the leading edge, poling across a river of
 * fire. It is as tall as the bar and never covers it, so the bar stays the
 * focus. A small redraw of the designer's sprite, in her golds.
 */
import type { Line } from '../line'
import { clamp } from '../math'
import { t } from '../widgets'
import { Canvas } from './canvas'

/** The rows it needs above the bar. */
export const FERRY_ROWS = 2

/** How long each frame of the stroke shows, in ms. */
const STROKE = 250
/** The sprite's dot column that meets the bar's leading edge. */
const BOW = 18
/** The lamp's center in the sprite, and how far its light reaches. */
const LAMP = { x: 18.5, y: 3, reach: 8, strength: 0.3 }

/** The ferry's own golds, not the palette's. In order: a tie goes to the first. */
const COLORS = {
  H: '#d6b268', // hull
  R: '#bc9c6a', // robe
  r: '#766440', // robe shade
  P: '#e2cea0', // pole
  S: '#aa8c5a', // post
  h: '#967642', // hull shade
  L: '#ffecb4', // lantern
}
type Part = keyof typeof COLORS
const PARTS = Object.keys(COLORS) as Part[]

/** The stroke: the pole swings forward, then back. */
const FRAMES = [
  [
    '.....RR....P........',
    '....rRRR..P.........',
    '....r..R.P......SSS.',
    '....rRRRP.......S.L.',
    '...rrRRRP.......S.L.',
    'H..rrRRP........S...',
    'HHHHHHHHHHHHHHHHHH..',
    '.hhhhhhhhhhhhhhhh...',
  ],
  [
    '.....RR...P.........',
    '....rRRR..P.........',
    '....r..R.P......SSS.',
    '....rRRR.P......S.L.',
    '...rrRRRP.......S.L.',
    'H..rrRRRP.......S...',
    'HHHHHHHHHHHHHHHHHH..',
    '.hhhhhhhhhhhhhhhh...',
  ],
  [
    '.....RR..P..........',
    '....rRRR.P..........',
    '....r..R.P......SSS.',
    '....rRRRP.......S.L.',
    '...rrRRRP.......S.L.',
    'H..rrRRRP.......S...',
    'HHHHHHHHHHHHHHHHHH..',
    '.hhhhhhhhhhhhhhhh...',
  ],
]
const STROKES = [0, 1, 2, 1]

/** A cell has one color: its lantern's, then its most common part's. */
function colorOf(parts: Part[]): string {
  if (parts.includes('L')) return COLORS.L
  const count = (part: Part) => parts.filter((other) => other === part).length
  return COLORS[PARTS.reduce((a, b) => (count(b) > count(a) ? b : a))]
}

/**
 * The rows above a bar that starts at column 0 and is `width` columns wide,
 * on a canvas of `cols` columns. At the start only the lantern shows: the
 * boat comes in from the left as the bar fills.
 */
export function ferryRows(
  value: number,
  width: number,
  cols: number,
  ms: number,
): Line[] {
  const sprite = FRAMES[STROKES[Math.floor(ms / STROKE) % STROKES.length]]
  const left = Math.round(clamp(value) * width * 2) - BOW
  const canvas = new Canvas(cols, FERRY_ROWS, { color: '#e4b45a', page: t.bg })
  canvas.shine({
    x: left + LAMP.x,
    y: LAMP.y,
    rx: LAMP.reach,
    up: LAMP.reach,
    strength: LAMP.strength,
  })
  for (let row = 0; row < FERRY_ROWS; row++)
    for (let col = 0; col < cols; col++) {
      const dots: Array<[x: number, y: number, part: Part]> = []
      for (let y = row * 4; y < row * 4 + 4; y++)
        for (const x of [col * 2, col * 2 + 1]) {
          const part = sprite[y][x - left]
          if (part && part !== '.') dots.push([x, y, part as Part])
        }
      if (!dots.length) continue
      const color = colorOf(dots.map(([, , part]) => part))
      for (const [x, y] of dots) canvas.plot(x, y, color)
    }
  return canvas.lines()
}

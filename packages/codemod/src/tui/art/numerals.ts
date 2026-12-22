/** Numbers three rows tall, drawn on the dot grid: for the few that matter. */
import type { Line } from '../line'
import { DOT } from './dots'

const W = 7
const H = 11
const PEN = 2

/** Seven strokes: top, upper right, lower right, bottom, the left two, middle. */
const STROKES = [
  'abcdef',
  'bc',
  'abged',
  'abgcd',
  'fgbc',
  'afgcd',
  'afgedc',
  'abc',
  'abcdefg',
  'abcdfg',
]

const inStroke = (stroke: string, x: number, y: number): boolean => {
  const half = (H - 1) / 2
  switch (stroke) {
    case 'a':
      return y < PEN
    case 'd':
      return y >= H - PEN
    case 'g':
      return Math.abs(y - half) <= PEN / 2
    case 'b':
      return x >= W - PEN && y <= half
    case 'c':
      return x >= W - PEN && y >= half
    case 'f':
      return x < PEN && y <= half
    default:
      return x < PEN && y >= half
  }
}

/** `value` as three rows; `color` by how far down the row is (0–1). */
export function numeral(value: number, color: (k: number) => string): Line[] {
  const digits = [...String(Math.max(0, Math.round(value)))].map(Number)
  return [0, 1, 2].map((r) => [
    {
      text: digits
        .map((digit) =>
          Array.from({ length: 4 }, (_, c) => {
            let bits = 0
            for (let j = 0; j < 4; j++) {
              for (let i = 0; i < 2; i++) {
                const [x, y] = [c * 2 + i, r * 4 + j]
                if (x >= W || y >= H) continue
                // Soft corners, except where a 1 or a 7 needs its end
                const corner =
                  (x === 0 || x === W - 1) && (y === 0 || y === H - 1)
                if (corner && digit !== 1 && digit !== 7) continue
                if ([...STROKES[digit]].some((s) => inStroke(s, x, y))) {
                  bits |= DOT[j][i]
                }
              }
            }
            return bits ? String.fromCharCode(0x2800 + bits) : ' '
          }).join(''),
        )
        .join(' '),
      fg: color(r / 2),
    },
  ])
}

/**
 * Big letters for the title of the ending, drawn from strokes on the dot grid:
 * the same wide, heavy shapes as the baked wordmark, without a font. Only the
 * letters the title needs exist.
 */

export const CAP = 14
const BAR = 3
/** Half the middle bar: thinner than the others, so the gaps stay open. */
const MID = 1.2
/** Narrow letters get thinner stems, or their insides close up. */
const stemOf = (w: number) => (w >= 13 ? 4 : w >= 11 ? 3 : 2)
/** How far the side of a letter falls away, in dots. */
export const DEPTH = 3
/** Between letters: room for the side of one before the next. */
const GAP = 4

type Inside = (x: number, y: number) => boolean

/** A box from (x0, y0) to (x1, y1), rounded on the sides asked for. */
const box =
  (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r = 0,
    round: { tl?: boolean; tr?: boolean; bl?: boolean; br?: boolean } = {},
  ): Inside =>
  (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false
    const left = x < x0 + r
    const top = y < y0 + r
    if ((!left && x <= x1 - r) || (!top && y <= y1 - r)) return true
    const corner = left ? (top ? 'tl' : 'bl') : top ? 'tr' : 'br'
    if (!round[corner]) return true
    const cx = left ? x0 + r : x1 - r
    const cy = top ? y0 + r : y1 - r
    return Math.hypot(x - cx, y - cy) <= r
  }

/** A stroke of `width` between two points. */
const stroke =
  (ax: number, ay: number, bx: number, by: number, width: number): Inside =>
  (x, y) =>
    // Its width is measured flat, so both ends are cut level
    y >= Math.min(ay, by) &&
    y <= Math.max(ay, by) &&
    Math.abs(x - (ax + ((bx - ax) * (y - ay)) / (by - ay))) <= width / 2

const any =
  (...parts: Inside[]): Inside =>
  (x, y) =>
    parts.some((part) => part(x, y))
const without =
  (whole: Inside, hole: Inside): Inside =>
  (x, y) =>
    whole(x, y) && !hole(x, y)

const right = { tr: true, br: true }
const all = { ...right, tl: true, bl: true }
const bottom = { bl: true, br: true }

/** An S, or with `flip` a 2: its upper and lower halves change sides. */
const snake =
  (w: number, flip: boolean): Inside =>
  (x, y) => {
    const middle = CAP / 2
    const outer = without(
      box(0, 0, w, CAP, flip ? 4 : 5, flip ? { tl: true, tr: true } : all),
      any(
        box(stemOf(w), BAR, w - stemOf(w), middle - MID, 1),
        box(stemOf(w), middle + MID, w - stemOf(w), CAP - BAR, 1),
      ),
    )
    if (!outer(x, y)) return false
    // Each half is open on one side
    const upper = y > BAR && y < middle - MID
    const lower = y > middle + MID && y < CAP - BAR
    const leftSide = x < w / 2
    return !((upper && leftSide === flip) || (lower && leftSide !== flip))
  }

const GLYPHS: Record<string, (w: number) => [width: number, shape: Inside]> = {
  ' ': () => [4, () => false],
  C: (w) => [
    w,
    without(
      box(0, 0, w, CAP, 6, all),
      any(
        box(stemOf(w), BAR, w - stemOf(w), CAP - BAR, 3, all),
        box(w - stemOf(w) - 1, 5, w, CAP - 5),
      ),
    ),
  ],
  E: (w) => [
    w - 1,
    any(
      box(0, 0, stemOf(w), CAP),
      box(0, 0, w - 1, BAR),
      box(0, CAP / 2 - MID, w - 2, CAP / 2 + MID),
      box(0, CAP - BAR, w - 1, CAP),
    ),
  ],
  R: (w) => [
    w,
    any(
      box(0, 0, stemOf(w), CAP),
      without(
        box(0, 0, w, 9.5, 4, right),
        box(stemOf(w), BAR, w - stemOf(w), 6.5, 1.5, right),
      ),
      stroke(w * 0.5, 8, w - 2, CAP, 5),
    ),
  ],
  B: (w) => [
    w,
    without(
      any(
        box(0, 0, w - 1, CAP / 2 + 1, 4, right),
        box(0, CAP / 2 - 1, w, CAP, 4, right),
      ),
      any(
        box(stemOf(w), BAR, w - stemOf(w) - 1, CAP / 2 - MID, 1),
        box(stemOf(w), CAP / 2 + MID, w - stemOf(w), CAP - BAR, 1),
      ),
    ),
  ],
  U: (w) => [
    w,
    without(
      box(0, 0, w, CAP, 5, bottom),
      box(stemOf(w), -1, w - stemOf(w), CAP - BAR, 2, bottom),
    ),
  ],
  S: (w) => [w, snake(w, false)],
  V: (w) => [
    w + 1,
    any(
      stroke(2.5, 0, (w + 1) / 2 - 0.5, CAP, stemOf(w) + 1),
      stroke(w - 1.5, 0, (w + 1) / 2 + 0.5, CAP, stemOf(w) + 1),
    ),
  ],
  2: (w) => [w, snake(w, true)],
}

export interface TitleDot {
  x: number
  y: number
  /** Which letter it belongs to. */
  letter: number
  /** The front of a letter, or how deep into its side: 1 to `DEPTH`. */
  depth: number
}

export interface Title {
  dots: TitleDot[]
  width: number
  height: number
}

const cache = new Map<string, Title>()

/** `text` as dots, its letters `size` dots wide. */
export function titleDots(text: string, size: number): Title {
  const key = `${text}|${size}`
  const known = cache.get(key)
  if (known) return known
  const face = new Set<string>()
  const dots: TitleDot[] = []
  const letters: Array<[x: number, width: number, shape: Inside]> = []
  let left = 0
  for (const char of text) {
    const [width, shape] = GLYPHS[char](size)
    letters.push([left, width, shape])
    left += width + GAP
  }
  letters.forEach(([x0, width, shape], letter) => {
    for (let y = 0; y < CAP; y++) {
      for (let x = 0; x < width; x++) {
        if (!shape(x + 0.5, y + 0.5)) continue
        face.add(`${x0 + x},${y}`)
        dots.push({ x: x0 + x, y, letter, depth: 0 })
      }
    }
  })
  const front = [...dots]
  // One dark dot in front of the next letter keeps them apart
  const near = (x: number, y: number) =>
    face.has(`${x + 1},${y}`) || face.has(`${x},${y + 1}`)
  const side = new Set<string>()
  for (let depth = 1; depth <= DEPTH; depth++) {
    for (const { x, y, letter } of front) {
      const at = `${x + depth},${y + depth}`
      if (face.has(at) || side.has(at) || near(x + depth, y + depth)) continue
      side.add(at)
      dots.push({ x: x + depth, y: y + depth, letter, depth })
    }
  }
  const title = { dots, width: left - GAP + DEPTH, height: CAP + DEPTH }
  cache.set(key, title)
  return title
}

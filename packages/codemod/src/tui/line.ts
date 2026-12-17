/**
 * A screen is a list of lines, and a line is a list of styled segments. The
 * screens build lines as pure functions of their data and the time; `toAnsi`
 * turns a line into the escape codes for the terminal's color depth.
 */
import stringWidth from 'string-width'
import { colorCode, type ColorDepth } from './color'

export interface Style {
  /** `#rrggbb` */
  fg?: string
  /** `#rrggbb` */
  bg?: string
  bold?: boolean
}

export interface Seg extends Style {
  text: string
}

export type Line = Seg[]

export const seg = (text: string, fg?: string, style: Style = {}): Seg => ({
  text,
  fg,
  ...style,
})

/** Visible columns. */
export const lineWidth = (line: Line): number =>
  line.reduce((sum, s) => sum + stringWidth(s.text), 0)

/** The text without styles. */
export const plain = (line: Line): string => line.map((s) => s.text).join('')

/** `count` blank columns. */
export const space = (count: number): Seg => ({
  text: ' '.repeat(Math.max(0, count)),
})

/** Cut a line to `max` columns, ending in `…` when anything was cut. */
export function truncateLine(line: Line, max: number): Line {
  if (lineWidth(line) <= max) return line
  const out: Line = []
  let left = Math.max(0, max - 1)
  let last: Seg | undefined
  for (const s of line) {
    if (left <= 0) break
    let text = ''
    for (const char of s.text) {
      const w = stringWidth(char)
      if (w > left) {
        left = 0
        break
      }
      text += char
      left -= w
    }
    if (text) out.push({ ...s, text })
    last = s
  }
  if (max > 0) out.push({ ...(last ?? line[0]), text: '…' })
  return out
}

/** Keep the end of a text in `max` columns: `…/forms/date-range.tsx`. */
export function truncateStart(text: string, max: number): string {
  if (stringWidth(text) <= max) return text
  const chars = [...text]
  let kept = ''
  let width = 0
  for (let i = chars.length - 1; i >= 0; i--) {
    const w = stringWidth(chars[i])
    if (width + w > max - 1) break
    kept = chars[i] + kept
    width += w
  }
  return max > 0 ? `…${kept}` : ''
}

/** Pad (or cut) a line to exactly `width` columns. */
export function fit(
  line: Line,
  width: number,
  align: 'left' | 'right' = 'left',
): Line {
  const cut = truncateLine(line, width)
  const gap = space(width - lineWidth(cut))
  return align === 'right' ? [gap, ...cut] : [...cut, gap]
}

export interface Cell {
  content: Line | Seg | string
  /** Fixed width in columns. Without one, the cell takes what is left. */
  width?: number
  align?: 'left' | 'right'
}

const asLine = (content: Cell['content']): Line =>
  typeof content === 'string'
    ? [seg(content)]
    : Array.isArray(content)
      ? content
      : [content]

/**
 * Lay cells out in `width` columns, like a row of flex boxes: fixed cells
 * keep their width and the cells without one share what is left.
 */
export function row(width: number, cells: Cell[]): Line {
  const fixed = cells.reduce((sum, c) => sum + (c.width ?? 0), 0)
  const flexible = cells.filter((c) => c.width === undefined).length
  const share = flexible ? Math.max(0, width - fixed) / flexible : 0
  let given = 0
  let seen = 0
  return cells.flatMap((cell) => {
    let w = cell.width
    if (w === undefined) {
      seen++
      // The last flexible cell takes the rounding remainder
      w =
        seen === flexible
          ? Math.max(0, width - fixed - given)
          : Math.floor(share)
      given += w
    }
    return fit(asLine(cell.content), w, cell.align)
  })
}

/** The same line with a background behind every segment. */
export const withBackground = (line: Line, bg: string): Line =>
  line.map((s) => ({ ...s, bg: s.bg ?? bg }))

const styleCodes = (style: Style, depth: ColorDepth): string[] => {
  const codes: string[] = []
  if (style.bold) codes.push('1')
  const fg = style.fg && colorCode(style.fg, depth, 'fg')
  if (fg) codes.push(fg)
  const bg = style.bg && colorCode(style.bg, depth, 'bg')
  if (bg) codes.push(bg)
  return codes
}

/** The line as text with SGR escape codes, merging runs of one style. */
export function toAnsi(line: Line, depth: ColorDepth): string {
  let out = ''
  let current = ''
  for (const s of line) {
    if (!s.text) continue
    const codes = styleCodes(s, depth).join(';')
    if (codes !== current) {
      out += current ? '\x1b[0m' : ''
      out += codes ? `\x1b[${codes}m` : ''
      current = codes
    }
    out += s.text
  }
  return current ? `${out}\x1b[0m` : out
}

/**
 * At most `max` lines: blank lines go first, doubled ones before single
 * ones, then lines from the top. Ink redraws the whole screen and flickers
 * when a frame is taller than the window.
 */
export function fitHeight(lines: Line[], max: number): Line[] {
  const out = [...lines]
  const isBlank = (line: Line | undefined) =>
    line !== undefined && plain(line).trim() === ''
  for (const doubled of [true, false]) {
    for (let i = out.length - 1; i > 0 && out.length > max; i--) {
      if (isBlank(out[i]) && (!doubled || isBlank(out[i - 1]))) out.splice(i, 1)
    }
  }
  return out.length > max ? out.slice(out.length - Math.max(0, max)) : out
}

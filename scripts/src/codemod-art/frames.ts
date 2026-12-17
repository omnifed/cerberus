/**
 * Draws a captured terminal frame (24-bit ANSI, as Ink writes it) as a PNG,
 * the way a modern terminal shows it: braille as 2 × 4 round dots filling
 * the cell, box drawing as lines that join, and other text in a monospace
 * font. Rendered with resvg (`CODEMOD_ART_DEPS`).
 */
import { loadResvg } from './resvg'
import { fontInfo } from './wordmark'

export interface FrameStyle {
  /** Cell size in px. */
  cell?: { w: number; h: number }
  background?: string
  /** Monospace .ttf files for the text, regular then bold (`CODEMOD_ART_MONO`, comma-separated). */
  mono?: string[]
  /** The mono font's family name. */
  family?: string
  /** Padding around the grid, in px. */
  pad?: number
}

interface Cell {
  char: string
  fg: string | null
  bg: string | null
  bold: boolean
}

const TEXT = '#f4f3f2'
const PAGE = '#0e0d0c'

/** Parse ANSI into rows of cells, `cols` wide. */
export function parseAnsi(ansi: string, cols: number): Cell[][] {
  const rows: Cell[][] = []
  let style = {
    fg: null as string | null,
    bg: null as string | null,
    bold: false,
  }
  for (const raw of ansi.replace(/\r/g, '').split('\n')) {
    const row: Cell[] = []
    // oxlint-disable-next-line no-control-regex
    const parts = raw.split(/\x1b\[([0-9;?]*)([A-Za-z])/)
    for (let i = 0; i < parts.length; i += 3) {
      for (const char of parts[i]) {
        if (row.length < cols) row.push({ char, ...style })
      }
      if (parts[i + 2] !== 'm') continue
      const codes =
        parts[i + 1] === '' ? [0] : parts[i + 1].split(';').map(Number)
      for (let j = 0; j < codes.length; j++) {
        const n = codes[j]
        if (n === 0) style = { fg: null, bg: null, bold: false }
        else if (n === 1) style = { ...style, bold: true }
        else if (n === 22) style = { ...style, bold: false }
        else if (n === 39) style = { ...style, fg: null }
        else if (n === 49) style = { ...style, bg: null }
        else if ((n === 38 || n === 48) && codes[j + 1] === 2) {
          const hex = codes
            .slice(j + 2, j + 5)
            .map((v) => v.toString(16).padStart(2, '0'))
            .join('')
          style =
            n === 38 ? { ...style, fg: `#${hex}` } : { ...style, bg: `#${hex}` }
          j += 4
        }
      }
    }
    rows.push(row)
  }
  while (rows.length && rows.at(-1)?.every((c) => c.char === ' ' && !c.bg)) {
    rows.pop()
  }
  return rows
}

const BRAILLE = [
  [0, 0, 0x01],
  [0, 1, 0x02],
  [0, 2, 0x04],
  [1, 0, 0x08],
  [1, 1, 0x10],
  [1, 2, 0x20],
  [0, 3, 0x40],
  [1, 3, 0x80],
] as const

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** An SVG of the grid, `rows` tall (padded with blank rows). */
export function frameSvg(
  ansi: string,
  { cols, rows }: { cols: number; rows?: number },
  {
    cell = { w: 9, h: 18 },
    background = PAGE,
    pad = 12,
    family = 'monospace',
  }: FrameStyle = {},
) {
  const grid = parseAnsi(ansi, cols)
  const height = rows ?? grid.length
  const W = cols * cell.w + pad * 2
  const H = height * cell.h + pad * 2
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`,
    `<rect width="100%" height="100%" fill="${background}"/>`,
  ]
  const r = Math.min(cell.w / 2, cell.h / 4) * 0.36
  const stroke = Math.max(1, cell.w / 9)
  grid.slice(0, height).forEach((row, y) => {
    row.forEach(({ char, fg, bg, bold }, x) => {
      const x0 = pad + x * cell.w
      const y0 = pad + y * cell.h
      if (bg) {
        out.push(
          `<rect x="${x0}" y="${y0}" width="${cell.w + 0.5}" height="${cell.h + 0.5}" fill="${bg}"/>`,
        )
      }
      if (char === ' ') return
      const color = fg ?? TEXT
      const cp = char.codePointAt(0) as number
      if (cp >= 0x2800 && cp <= 0x28ff) {
        const bits = cp - 0x2800
        for (const [dx, dy, mask] of BRAILLE) {
          if (!(bits & mask)) continue
          const cx = x0 + (dx + 0.5) * (cell.w / 2)
          const cy = y0 + (dy + 0.5) * (cell.h / 4)
          out.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`)
        }
        return
      }
      const mx = x0 + cell.w / 2
      const my = y0 + cell.h / 2
      const line = (d: string) =>
        out.push(
          `<path d="${d}" stroke="${color}" stroke-width="${stroke}" fill="none"/>`,
        )
      const rad = cell.w / 2
      switch (char) {
        case '─':
          return line(`M${x0} ${my}H${x0 + cell.w}`)
        case '│':
          return line(`M${mx} ${y0}V${y0 + cell.h}`)
        case '╭':
          return line(
            `M${x0 + cell.w} ${my}H${mx + rad}A${rad} ${rad} 0 0 0 ${mx} ${my + rad}V${y0 + cell.h}`,
          )
        case '╮':
          return line(
            `M${x0} ${my}H${mx - rad}A${rad} ${rad} 0 0 1 ${mx} ${my + rad}V${y0 + cell.h}`,
          )
        case '╰':
          return line(
            `M${mx} ${y0}V${my - rad}A${rad} ${rad} 0 0 0 ${mx + rad} ${my}H${x0 + cell.w}`,
          )
        case '╯':
          return line(
            `M${mx} ${y0}V${my - rad}A${rad} ${rad} 0 0 1 ${mx - rad} ${my}H${x0}`,
          )
      }
      out.push(
        `<text x="${x0}" y="${y0 + cell.h * 0.76}" font-family="${family}" font-size="${cell.h * 0.74}"${bold ? ' font-weight="700"' : ''} fill="${color}">${esc(char)}</text>`,
      )
    })
  })
  out.push('</svg>')
  return out.join('')
}

/** A PNG of a frame. */
export function framePng(
  ansi: string,
  size: { cols: number; rows?: number },
  style: FrameStyle = {},
): Uint8Array {
  const Resvg = loadResvg()
  const mono = style.mono ?? process.env.CODEMOD_ART_MONO?.split(',')
  if (!mono?.length) {
    throw new Error('Set CODEMOD_ART_MONO to a monospace .ttf for the text')
  }
  const family = fontInfo(mono[0]).family
  return new Resvg(frameSvg(ansi, size, { ...style, family }), {
    font: {
      fontFiles: mono,
      loadSystemFonts: false,
      defaultFontFamily: family,
      monospaceFamily: family,
    },
  })
    .render()
    .asPng()
}

/**
 * Bakes the codemod's 3D dot wordmark: `packages/codemod/src/tui/art/wordmark.ts`.
 *
 * The text is rendered with resvg from a font file, sampled to dots, and
 * given a dense, gradient-lit front face and a dithered extrusion that falls
 * away down-right, in Acheron amber. The package ships only the baked grids,
 * so it needs no font or SVG renderer at runtime.
 *
 *   CODEMOD_ART_DEPS=<dir> bun scripts/src/codemod-art/wordmark.ts <font.ttf> [options]
 *
 *   --name <label>   The font's name in the header comment (default: from the file)
 *   --cap <ratio>    Cap height as a share of the em (default: the font's OS/2 value)
 *   --rows <n>       Text rows of the front face's cap height (default 4)
 *   --depth <n>      Extrusion in dots (default 5)
 *   --tracking <em>  Letter spacing (default 0.1)
 *   --out <file>     Where to write the module (default: the package's wordmark.ts)
 *
 * Ported from the prototype's `art/wordmark.mjs` (`git show 44cb75b1:packages/codemod/prototype/art/wordmark.mjs`).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { loadResvg } from './resvg'

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((r) => r.map((v) => (v + 0.5) / 16))
const DOT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
]
const hex = (h: string) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16))
const lerp = (a: string, b: string, t: number) =>
  '#' +
  hex(a)
    .map((v, i) =>
      Math.round(v + (hex(b)[i] - v) * Math.max(0, Math.min(1, t)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

// --- Font metadata, read from the file --------------------------------------

export interface FontInfo {
  family: string
  /** Typographic subfamily, such as "ExtraBold". */
  style: string
  weight: number
  /** Cap height as a share of the em. */
  cap: number
}

export function fontInfo(file: string): FontInfo {
  const buf = readFileSync(file)
  const tables = new Map<string, number>()
  const count = buf.readUInt16BE(4)
  for (let i = 0; i < count; i++) {
    const at = 12 + i * 16
    tables.set(buf.toString('latin1', at, at + 4), buf.readUInt32BE(at + 8))
  }
  const head = tables.get('head') as number
  const os2 = tables.get('OS/2') as number
  const unitsPerEm = buf.readUInt16BE(head + 18)
  const weight = buf.readUInt16BE(os2 + 4)
  const cap = buf.readInt16BE(os2 + 88) / unitsPerEm
  // Names: typographic family/subfamily (16/17) first, then 1/2
  const name = tables.get('name') as number
  const names = new Map<number, string>()
  const records = buf.readUInt16BE(name + 2)
  const strings = name + buf.readUInt16BE(name + 4)
  for (let i = 0; i < records; i++) {
    const at = name + 6 + i * 12
    const platform = buf.readUInt16BE(at)
    const id = buf.readUInt16BE(at + 6)
    const length = buf.readUInt16BE(at + 8)
    const offset = strings + buf.readUInt16BE(at + 10)
    if (platform !== 3 || names.has(id)) continue
    const raw = buf.subarray(offset, offset + length)
    names.set(id, Buffer.from(raw).swap16().toString('utf16le'))
  }
  return {
    family: names.get(16) ?? names.get(1) ?? 'Font',
    style: names.get(17) ?? names.get(2) ?? '',
    weight,
    cap,
  }
}

// --- Render -------------------------------------------------------------------

/** `[char, color, kind]`: a braille cell, its color and face or side. */
export type WordmarkCell = [string, string | null, ('face' | 'side')?]

export interface WordmarkOptions {
  font: string
  text?: string
  rows?: number
  tracking?: number
  depth?: number
  gap?: number
  cap?: number
  faceTop?: string
  faceBottom?: string
  sideNear?: string
  sideFar?: string
}

export function renderWordmark({
  font,
  text = 'CERBERUS',
  rows = 4, // text rows of the front face's cap height
  tracking = 0.1, // em
  depth = 5, // extrusion in dots
  gap = 1, // knockout between face and extrusion, in dots
  cap,
  faceTop = '#fbeddb', // brand.20
  faceBottom = '#eca64b', // brand.60
  sideNear = '#8e642d', // brand.80
  sideFar = '#2f210f', // brand.100
}: WordmarkOptions): WordmarkCell[][] {
  const Resvg = loadResvg()
  const info = fontInfo(font)
  const capDots = rows * 4
  // Render the text so its caps span capDots dots
  const em = capDots / (cap ?? info.cap)
  const pad = depth + 2
  const svgW = Math.ceil(em * text.length * 1.2) + pad * 2
  const svgH = capDots + pad * 2
  const S = 6 // supersample per dot
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW * S}" height="${svgH * S}">
    <rect width="100%" height="100%" fill="#000"/>
    <text x="${pad * S}" y="${(pad + capDots) * S}" font-family="${info.family}" font-weight="${info.weight}" font-size="${em * S}" letter-spacing="${tracking * em * S}" fill="#fff">${text}</text>
  </svg>`
  const img = new Resvg(svg, {
    font: {
      fontFiles: [font],
      loadSystemFonts: false,
      defaultFontFamily: info.family,
    },
  }).render()
  const W = img.width
  const px = img.pixels
  const DW = Math.floor(img.width / S)
  const DH = Math.floor(img.height / S)
  const face = new Uint8Array(DW * DH)
  for (let y = 0; y < DH; y++) {
    for (let x = 0; x < DW; x++) {
      let s = 0
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) s += px[((y * S + j) * W + x * S + i) * 4]
      face[y * DW + x] = s / (S * S * 255) > 0.5 ? 1 : 0
    }
  }
  const F = (x: number, y: number) =>
    x < 0 || y < 0 || x >= DW || y >= DH ? 0 : face[y * DW + x]
  // Depth per dot: the nearest k (1..depth) where the face shifted by (k,k) covers it
  const depthAt = (x: number, y: number) => {
    for (let k = 1; k <= depth; k++)
      if (F(x - k, y - Math.round(k * 0.8))) return k
    return 0
  }

  // Crop to content
  let minX = DW
  let maxX = 0
  let minY = DH
  let maxY = 0
  for (let y = 0; y < DH; y++) {
    for (let x = 0; x < DW; x++) {
      if (F(x, y) || depthAt(x, y)) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    }
  }
  if (minX > maxX) throw new Error(`${font} drew nothing for "${text}"`)
  minY = minY - (minY % 4)
  minX = minX - (minX % 2)
  const cols = Math.ceil((maxX - minX + 1) / 2)
  const outRows = Math.ceil((maxY - minY + 1) / 4)
  const faceTopY = minY
  const faceH = capDots

  const lines: WordmarkCell[][] = []
  for (let r = 0; r < outRows; r++) {
    const line: WordmarkCell[] = []
    for (let c = 0; c < cols; c++) {
      let bits = 0
      let fsum = 0
      let fn = 0
      let dsum = 0
      let dn = 0
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 2; i++) {
          const x = minX + c * 2 + i
          const y = minY + r * 4 + j
          if (F(x, y)) {
            bits |= DOT[j][i]
            fsum += (y - faceTopY) / faceH
            fn++
            continue
          }
          const k = depthAt(x, y)
          if (!k) continue
          // Knockout: keep a clear ring around the face so letters stay legible
          let near = false
          for (let dy = -gap; dy <= gap && !near; dy++) {
            for (let dx = -gap; dx <= gap; dx++) {
              if (F(x + dx, y + dy)) {
                near = true
                break
              }
            }
          }
          if (near) continue
          // Extrusion thins out with depth: the dot gradient carries the 3D
          const density = 0.95 - ((k - 1) / depth) * 0.85
          if (density > BAYER4[y % 4][x % 4]) {
            bits |= DOT[j][i]
            dsum += k
            dn++
          }
        }
      }
      // A cell that holds face dots shows only the face (no bright specks in counters)
      if (fn) {
        bits = 0
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 2; i++)
            if (F(minX + c * 2 + i, minY + r * 4 + j)) bits |= DOT[j][i]
      }
      if (!bits) {
        line.push([' ', null])
        continue
      }
      const col = fn
        ? lerp(faceTop, faceBottom, fsum / fn)
        : lerp(sideNear, sideFar, (dsum / dn - 1) / Math.max(1, depth - 1))
      line.push([String.fromCharCode(0x2800 + bits), col, fn ? 'face' : 'side'])
    }
    lines.push(line)
  }
  return lines
}

// --- The module ------------------------------------------------------------------

const PALETTE_DIGITS =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** The grids `wordmark.ts` holds: palette in order of first use. */
export function toGrids(cells: WordmarkCell[][]): {
  palette: string[]
  chars: string[]
  colors: string[]
  faces: string[]
} {
  // More colors than digits: merge near ones (channels rounded to a coarser step)
  const distinct = new Set(
    cells
      .flat()
      .map(([, color]) => color)
      .filter(Boolean),
  )
  if (distinct.size > PALETTE_DIGITS.length) {
    for (let step = 2; ; step++) {
      const round = (c: string) =>
        '#' +
        hex(c)
          .map((v) =>
            Math.min(255, Math.round(v / step) * step)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
      const merged = new Set([...distinct].map((c) => round(c as string)))
      if (merged.size <= PALETTE_DIGITS.length) {
        return toGrids(
          cells.map((line) =>
            line.map(([char, color, kind]): WordmarkCell => [
              char,
              color && round(color),
              kind,
            ]),
          ),
        )
      }
    }
  }
  const palette: string[] = []
  const digit = (color: string) => {
    let i = palette.indexOf(color)
    if (i < 0) i = palette.push(color) - 1
    if (i >= PALETTE_DIGITS.length) {
      throw new Error(`More than ${PALETTE_DIGITS.length} colors`)
    }
    return PALETTE_DIGITS[i]
  }
  const chars = cells.map((line) => line.map(([char]) => char).join(''))
  const colors = cells.map((line) =>
    line.map(([, color]) => (color ? digit(color) : '.')).join(''),
  )
  const faces = cells.map((line) =>
    line
      .map(([, color, kind]) => (!color ? '.' : kind === 'face' ? 'f' : 's'))
      .join(''),
  )
  return { palette, chars, colors, faces }
}

export function toModule(
  grids: ReturnType<typeof toGrids>,
  about: { font: string; rows: number; depth: number },
) {
  const list = (items: string[]) =>
    `[\n${items.map((item) => `    '${item}',\n`).join('')}  ]`
  return `/**
 * The 3D dot wordmark ("CERBERUS" in ${about.font}, ${about.rows} rows, depth ${about.depth}),
 * baked so the runtime needs no font or SVG renderer. Three grids of the
 * same size: the braille characters, each cell's color as an index into
 * \`palette\` (\`.\` for none), and whether it is the letter face (\`f\`) or
 * its extruded side (\`s\`).
 *
 * Generated by \`scripts/src/codemod-art/wordmark.ts\`, a dev-only script
 * that needs the font file and \`@resvg/resvg-js\` (see its README). Edit the
 * script and regenerate rather than editing these grids by hand.
 */
export const WORDMARK = {
  palette: ${list(grids.palette)},
  chars: ${list(grids.chars)},
  colors: ${list(grids.colors)},
  faces: ${list(grids.faces)},
}

/** Digits of the \`colors\` grid, in palette order. */
export const PALETTE_DIGITS =
  '${PALETTE_DIGITS}'
`
}

// --- CLI -------------------------------------------------------------------------

export const PACKAGE_WORDMARK = path.resolve(
  import.meta.dir,
  '../../../packages/codemod/src/tui/art/wordmark.ts',
)

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      name: { type: 'string' },
      cap: { type: 'string' },
      rows: { type: 'string' },
      depth: { type: 'string' },
      tracking: { type: 'string' },
      out: { type: 'string' },
    },
  })
  const font = positionals[0]
  if (!font) {
    console.error('Usage: bun scripts/src/codemod-art/wordmark.ts <font.ttf>')
    process.exit(2)
  }
  const info = fontInfo(font)
  const rows = Number(values.rows ?? 4)
  const depth = Number(values.depth ?? 5)
  const cells = renderWordmark({
    font,
    rows,
    depth,
    cap: values.cap ? Number(values.cap) : undefined,
    tracking: values.tracking ? Number(values.tracking) : undefined,
  })
  const name = values.name ?? `${info.family} ${info.style}`.trim()
  const out = values.out ?? PACKAGE_WORDMARK
  writeFileSync(out, toModule(toGrids(cells), { font: name, rows, depth }))
  console.log(
    `wrote ${path.relative(process.cwd(), out)}: ${name}, ${[...toGrids(cells).chars[0]].length} × ${cells.length}`,
  )
}

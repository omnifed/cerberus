// 3D wordmark on a braille canvas: a dense, gradient-lit front face and a
// dithered extrusion that falls away down-right, in Acheron amber.
import fs from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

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
const hex = (h) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16))
const lerp = (a, b, t) =>
  '#' +
  hex(a)
    .map((v, i) =>
      Math.round(v + (hex(b)[i] - v) * Math.max(0, Math.min(1, t)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

export function renderWordmark({
  text = 'CERBERUS',
  rows = 5, // text rows of the front face's cap height
  tracking = 0.1, // em
  depth = 5, // extrusion in dots
  gap = 1, // knockout between face and extrusion, in dots
  weight = 800,
  faceTop = '#fbeddb', // brand.20
  faceBottom = '#eca64b', // brand.60
  sideNear = '#8e642d', // brand.80
  sideFar = '#2f210f', // brand.100
  font,
} = {}) {
  if (!font) throw new Error('Pass font: a path to Poppins-ExtraBold.ttf')
  const capDots = rows * 4
  // Poppins cap height ≈ 0.70em; render the text so caps span capDots dots
  const em = capDots / 0.7
  const pad = depth + 2
  const svgW = Math.ceil(em * text.length * 0.9) + pad * 2
  const svgH = capDots + pad * 2
  const S = 6 // supersample per dot
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW * S}" height="${svgH * S}">
    <rect width="100%" height="100%" fill="#000"/>
    <text x="${pad * S}" y="${(pad + capDots) * S}" font-family="Poppins" font-weight="${weight}" font-size="${em * S}" letter-spacing="${tracking * em * S}" fill="#fff">${text}</text>
  </svg>`
  const img = new Resvg(svg, {
    font: {
      fontFiles: [font],
      loadSystemFonts: false,
      defaultFontFamily: 'Poppins',
    },
  }).render()
  const W = img.width,
    px = Buffer.from(img.pixels)
  const DW = Math.floor(img.width / S),
    DH = Math.floor(img.height / S)
  const face = new Uint8Array(DW * DH)
  for (let y = 0; y < DH; y++)
    for (let x = 0; x < DW; x++) {
      let s = 0
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) s += px[((y * S + j) * W + x * S + i) * 4]
      face[y * DW + x] = s / (S * S * 255) > 0.5 ? 1 : 0
    }
  const F = (x, y) =>
    x < 0 || y < 0 || x >= DW || y >= DH ? 0 : face[y * DW + x]
  // Depth per dot: the nearest k (1..depth) where the face shifted by (k,k) covers it
  const depthAt = (x, y) => {
    for (let k = 1; k <= depth; k++)
      if (F(x - k, y - Math.round(k * 0.8))) return k
    return 0
  }

  // Crop to content
  let minX = DW,
    maxX = 0,
    minY = DH,
    maxY = 0
  for (let y = 0; y < DH; y++)
    for (let x = 0; x < DW; x++)
      if (F(x, y) || depthAt(x, y)) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
  minY = minY - (minY % 4)
  minX = minX - (minX % 2)
  const cols = Math.ceil((maxX - minX + 1) / 2),
    outRows = Math.ceil((maxY - minY + 1) / 4)
  const faceTopY = minY,
    faceH = capDots

  const lines = []
  for (let r = 0; r < outRows; r++) {
    const line = []
    for (let c = 0; c < cols; c++) {
      let bits = 0,
        fsum = 0,
        fn = 0,
        dsum = 0,
        dn = 0
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 2; i++) {
          const x = minX + c * 2 + i,
            y = minY + r * 4 + j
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
          for (let dy = -gap; dy <= gap && !near; dy++)
            for (let dx = -gap; dx <= gap; dx++)
              if (F(x + dx, y + dy)) {
                near = true
                break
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
      line.push([
        String.fromCharCode(0x2800 + bits),
        col,
        fn ? 'face' : 'side',
        c / cols,
      ])
    }
    lines.push(line)
  }
  return lines
}

// Bake: node art/wordmark.mjs /path/to/Poppins-ExtraBold.ttf
if (import.meta.url === `file://${process.argv[1]}`) {
  const font = process.argv[2]
  const cells = renderWordmark({ rows: 4, depth: 5, font })
  fs.writeFileSync(
    new URL('./wordmark.json', import.meta.url),
    JSON.stringify(cells),
  )
  console.log('wrote art/wordmark.json', cells[0].length, 'x', cells.length)
}

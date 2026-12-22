/**
 * The ending: a flight down an avenue of burning pillars to Cerberus at the
 * gate of the underworld.
 *
 * A small software renderer. The world is in 3D units (x right, y up, z into
 * the screen) and a camera projects it onto the braille dot grid, far things
 * first, so near ones cover them. Every dot keeps how likely it is lit
 * (`dens`), how bright it is (`tone`) and what it's made of; an ordered dither
 * turns that into braille at the end. Like the splash, it is a pure function
 * of time.
 */
import { mix } from '../color'
import type { Line } from '../line'
import { clamp, easeInOut, easeOut, easeOutBack, rng } from '../math'
import { BAYER8, DOT } from './dots'
import { CAP, DEPTH, titleDots } from './letters'
import { buildFacets, type Facet, type Point } from './rig'

/** The timeline, in ms from the start. */
export const U = {
  /** The flight to the gate. */
  flight: 3600,
  roar: 3500,
  title: 3900,
  /** When the results show. */
  results: 4900,
  /** The roar comes back this often. */
  again: 9000,
} as const

const STONE = 0
const FIRE = 1
const GOLD = 2

/** Colors per material, dark to bright. Fire is the one place with red in it. */
const RAMPS = [
  ['#1b1a19', '#3a2a17', '#5e431e', '#8e642d', '#bd853c', '#f0b86f'],
  ['#3b120b', '#7c230e', '#c2410c', '#ea7a1e', '#f7b955', '#fff3dc'],
  ['#8e4a16', '#d9822b', '#eca64b', '#f4ca93', '#fbeddb', '#fffaf2'],
].map((stops) =>
  // Few colors, so runs of cells share one and a frame stays small
  Array.from({ length: 21 }, (_, i) => {
    const at = (i / 20) * (stops.length - 1)
    const from = Math.min(stops.length - 2, Math.floor(at))
    return mix(stops[from], stops[from + 1], at - from)
  }),
)

// --- Noise -------------------------------------------------------------------

const LATTICE = (() => {
  const random = rng(4242)
  return Float32Array.from({ length: 65536 }, random)
})()
const lattice = (x: number, y: number) => LATTICE[((y & 255) << 8) | (x & 255)]

/** Smooth noise, 0–1. */
function noise(x: number, y: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const top = lattice(x0, y0) * (1 - u) + lattice(x0 + 1, y0) * u
  const low = lattice(x0, y0 + 1) * (1 - u) + lattice(x0 + 1, y0 + 1) * u
  return top * (1 - v) + low * v
}

const turbulence = (x: number, y: number) =>
  noise(x, y) * 0.65 + noise(x * 2.1 + 7, y * 2.1) * 0.35

// --- The dot buffer and the camera -------------------------------------------

class Stage {
  readonly w: number
  readonly h: number
  readonly dens: Float32Array
  readonly tone: Float32Array
  readonly kind: Uint8Array

  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.w = cols * 2
    this.h = rows * 4
    this.dens = new Float32Array(this.w * this.h)
    this.tone = new Float32Array(this.w * this.h)
    this.kind = new Uint8Array(this.w * this.h)
  }

  put(x: number, y: number, dens: number, tone: number, kind: number) {
    const col = Math.round(x)
    const row = Math.round(y)
    if (col < 0 || row < 0 || col >= this.w || row >= this.h) return
    const i = row * this.w + col
    this.dens[i] = dens
    this.tone[i] = tone
    this.kind[i] = kind
  }

  /** Light on top of what is there: fire, sparks, glow. */
  glow(x: number, y: number, dens: number, tone: number, kind = FIRE) {
    const col = Math.round(x)
    const row = Math.round(y)
    if (col < 0 || row < 0 || col >= this.w || row >= this.h) return
    const i = row * this.w + col
    if (dens <= this.dens[i] && tone <= this.tone[i]) return
    this.dens[i] = Math.max(this.dens[i], dens)
    this.tone[i] = tone
    this.kind[i] = kind
  }

  /** Every dot inside a polygon. */
  fill(pts: Point[], paint: (x: number, y: number) => void) {
    let top = Infinity
    let end = -Infinity
    for (const [, y] of pts) {
      top = Math.min(top, y)
      end = Math.max(end, y)
    }
    const from = Math.max(0, Math.ceil(top - 0.5))
    const to = Math.min(this.h - 1, Math.floor(end - 0.5))
    for (let y = from; y <= to; y++) {
      const cuts: number[] = []
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i]
        const [bx, by] = pts[j]
        if (ay > y + 0.5 !== by > y + 0.5) {
          cuts.push(ax + ((bx - ax) * (y + 0.5 - ay)) / (by - ay))
        }
      }
      cuts.sort((a, b) => a - b)
      for (let c = 0; c + 1 < cuts.length; c += 2) {
        const last = Math.min(this.w - 1, Math.floor(cuts[c + 1] - 0.5))
        for (let x = Math.max(0, Math.ceil(cuts[c] - 0.5)); x <= last; x++) {
          paint(x, y)
        }
      }
    }
  }

  line(a: Point, b: Point, tone: number, kind = STONE) {
    const steps = Math.ceil(
      Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])),
    )
    // A line that starts next to the camera can be endless
    if (!Number.isFinite(steps) || steps > 4000) return
    for (let i = 0; i <= steps; i++) {
      const k = steps ? i / steps : 0
      this.put(
        a[0] + (b[0] - a[0]) * k,
        a[1] + (b[1] - a[1]) * k,
        1,
        tone,
        kind,
      )
    }
  }
}

interface Camera {
  x: number
  y: number
  z: number
  /** Dots per unit at a distance of 1. */
  f: number
  /** Where the horizon is on screen. */
  cx: number
  cy: number
}

const NEAR = 0.35
const project = (cam: Camera, x: number, y: number, z: number): Point => {
  const d = Math.max(NEAR, z - cam.z)
  return [
    cam.cx + (cam.f * (x - cam.x)) / d,
    cam.cy - (cam.f * (y - cam.y)) / d,
  ]
}

/** The dots of one cell as a braille character and its color. */
function cell(st: Stage, c: number, r: number, open = 1): [string, string?] {
  let bits = 0
  let most = 0
  let sum = 0
  let lit = 0
  let kind = STONE
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 2; i++) {
      const x = c * 2 + i
      const y = r * 4 + j
      const at = y * st.w + x
      if (st.dens[at] * open <= BAYER8[y % 8][x % 8]) continue
      bits |= DOT[j][i]
      lit++
      sum += st.tone[at]
      if (st.tone[at] >= most) {
        most = st.tone[at]
        kind = st.kind[at]
      }
    }
  }
  if (!bits) return [' ']
  const tone = clamp((most * 0.6 + (sum / lit) * 0.4) * (0.4 + 0.6 * open))
  return [
    String.fromCharCode(0x2800 + bits),
    RAMPS[kind][Math.round(tone * (RAMPS[kind].length - 1))],
  ]
}

/** Adds a character to a line, in the last segment when the style matches. */
function push(line: Line, char: string, fg?: string, bold?: boolean) {
  const last = line.at(-1)
  if (last && last.fg === fg && last.bold === bold) last.text += char
  else line.push({ text: char, fg, ...(bold ? { bold } : {}) })
}

const toLines = (st: Stage): Line[] =>
  Array.from({ length: st.rows }, (_, r) => {
    const line: Line = []
    for (let c = 0; c < st.cols; c++) push(line, ...cell(st, c, r))
    return line
  })

// --- The world ----------------------------------------------------------------

/** Cerberus stands here, on the path to the gate. */
const DOG_Z = 46
const GATE_Z = DOG_Z + 5
const START_Z = 0
const END_Z = DOG_Z - 7.2
const PATH = 2.6
const PILLAR_X = 5
const PILLARS = [-1, 4.5, 10, 15.5, 21, 26.5, 32, 37.5, 43, 48.5]

/** How much of a thing at depth `d` gets through the smoke. */
const clarity = (d: number) => clamp(1.12 - d / 34)

function sky(st: Stage, cam: Camera, ms: number, heat: number) {
  const gate = project(cam, 0, 3.4, GATE_Z)
  const size = Math.max(st.h * 0.34, (cam.f * 7) / (GATE_Z - cam.z))
  const t = ms / 1000
  const top = Math.min(st.h, Math.ceil(cam.cy) + 1)
  for (let y = 0; y < top; y++) {
    const v = (y - gate[1]) / size
    for (let x = 0; x < st.w; x++) {
      const u = (x - gate[0]) / (size * 1.7)
      const glow = Math.exp(-(u * u + v * v) * 1.3)
      if (glow < 0.03) continue
      const smoke = turbulence(x * 0.022 + t * 0.12, y * 0.05 + t * 0.35)
      const dens = glow * (0.12 + smoke * 0.42) * heat
      st.put(x, y, dens, 0.08 + dens * 0.85, FIRE)
    }
  }
  // Far mountains, which barely move as the camera does
  const base = cam.cy + 1
  let before = 0
  for (let x = 0; x < st.w; x++) {
    const at = (x - st.w / 2 + cam.x * 6) / st.h
    const away = Math.min(1, Math.abs(at) * 1.6)
    const tall =
      (noise(at * 7 + 40, 3) * 0.7 + noise(at * 19 + 9, 8) * 0.3) *
      st.h *
      0.27 *
      (0.25 + away)
    const peak = Math.round(base - tall)
    for (let y = peak; y < base; y++) {
      const lit = y - peak < 1 || (x > 0 && y < before && y >= peak)
      st.put(x, y, lit ? 0.85 : 0.03, lit ? 0.34 : 0.1, STONE)
    }
    before = peak
  }
}

/** The cave's teeth: they hang from above and rush past. */
function stalactites(st: Stage, cam: Camera) {
  const random = rng(77)
  const teeth = Array.from({ length: 34 }, (_, i) => {
    const side = random() < 0.5 ? -1 : 1
    return {
      x: side * (2 + random() * 11),
      z: 3 + i * 1.75,
      tip: 5.6 + random() * 2.6,
      width: 0.5 + random() * 0.9,
    }
  })
  for (const { x, z, tip, width } of teeth.toReversed()) {
    const d = z - cam.z
    if (d < 1.2) continue
    const k = clarity(d)
    const root = 15
    const [l, r, end, mid] = [
      project(cam, x - width, root, z),
      project(cam, x + width, root, z),
      project(cam, x, tip, z),
      project(cam, x + width * 0.25, root, z),
    ]
    st.fill([l, mid, end], (px, py) =>
      st.put(px, py, 0.1 * k, 0.16 + 0.12 * k, STONE),
    )
    st.fill([mid, r, end], (px, py) => st.put(px, py, 0.02, 0.1, STONE))
    st.line(l, end, 0.16 + 0.3 * k)
    st.line(r, end, 0.12 + 0.12 * k)
  }
}

function ground(st: Stage, cam: Camera, ms: number, heat: number) {
  const t = ms / 1000
  for (let y = Math.max(0, Math.ceil(cam.cy)); y < st.h; y++) {
    const d = (cam.f * cam.y) / (y + 0.5 - cam.cy)
    if (d > 60) continue
    const z = cam.z + d
    const unit = d / cam.f // world units per dot
    const far = clarity(d)
    const shade = 0.25 + 0.75 * far
    const row = Math.floor(z / 1.5)
    const acrossRow = z - row * 1.5 < (d * unit) / cam.y
    for (let x = 0; x < st.w; x++) {
      const wx = cam.x + (x - cam.cx) * unit
      const side = Math.abs(wx)
      if (side < PATH) {
        // Slabs of dark stone; the lava shows between them
        const shifted = wx + (row & 1 ? 0.65 : 0) + 20
        const alongCol = shifted % 1.3 < unit * 1.1
        if (acrossRow || alongCol) {
          st.put(x, y, 0.75 * shade, 0.2 + 0.32 * shade * heat, FIRE)
        } else {
          const wear = noise(wx * 3 + 50, z * 3)
          const light = 0.05 + 0.12 * wear * far
          st.put(x, y, light, 0.16 + 0.2 * wear, STONE)
        }
        continue
      }
      if (side < PATH + 0.12 + unit) {
        st.put(x, y, 1, 0.35 + 0.35 * shade, STONE)
        continue
      }
      // The river on both sides: bright veins in a cooling crust
      const flow = turbulence(wx * 0.8 + 31, z * 0.55 + t * 0.55)
      const vein = 1 - Math.abs(2 * flow - 1)
      const hot = vein * vein * vein * vein
      const pulse = 0.85 + 0.15 * Math.sin(t * 1.7 + z)
      const lit = clamp((0.1 + hot * 0.85) * pulse * heat)
      st.put(x, y, lit * shade, (0.12 + hot * 0.7) * (0.45 + 0.55 * far), FIRE)
    }
  }
}

/** A tongue of fire standing on (x, y), `size` dots wide. */
function flame(
  st: Stage,
  x: number,
  y: number,
  size: number,
  tall: number,
  ms: number,
  seed: number,
  power = 1,
) {
  if (size < 0.8) return
  const t = ms / 1000
  const half = Math.ceil(size)
  for (let dy = 0; dy < tall; dy++) {
    const v = dy / tall
    const sway =
      (noise(seed + t * 1.6, v * 2.2 - t * 1.4) - 0.5) * size * 1.3 * v
    for (let dx = -half; dx <= half; dx++) {
      // Narrow where it stands, widest a third of the way up
      const u = (dx - sway) / (size * (0.72 + 1.5 * v * (1 - v) - v * 0.35))
      const lick = turbulence(dx / (size * 0.62) + seed, v * 2.6 - t * 3.1)
      const heat = clamp(
        (1.08 - Math.abs(u) * 1.2 - v * 1.05 + (lick - 0.45) * 2.1) * power,
      )
      if (heat > 0.08) {
        // White only at the heart, red at the tips
        st.glow(
          x + dx,
          y - dy,
          0.25 + heat * 0.8,
          0.2 + heat * heat * 0.72 * (1 - v * 0.45),
        )
      }
    }
  }
}

interface Block {
  x: number
  y: number
  z: number
  w: number
  h: number
  deep: number
}

/** A block of stone: its front, and the side that faces the path. */
function block(st: Stage, cam: Camera, b: Block, light: number, flutes = 0) {
  const d = b.z - cam.z
  if (d < NEAR) return
  const k = clarity(d)
  const inner = b.x > cam.x ? b.x - b.w / 2 : b.x + b.w / 2
  const at = (x: number, y: number, z: number) => project(cam, x, y, z)
  const [x0, x1] = [b.x - b.w / 2, b.x + b.w / 2]
  const y1 = b.y + b.h
  const side = [
    at(inner, b.y, b.z),
    at(inner, y1, b.z),
    at(inner, y1, b.z + b.deep),
    at(inner, b.y, b.z + b.deep),
  ]
  // The side takes the light of the river and the gate
  st.fill(side, (x, y) => {
    const low = clamp((y - side[1][1]) / Math.max(1, side[0][1] - side[1][1]))
    const along =
      (x - side[0][0]) / Math.max(1, Math.abs(side[3][0] - side[0][0]))
    const groove = flutes && Math.abs((along * flutes) % 1) < 0.28 ? 0.25 : 1
    st.put(
      x,
      y,
      (0.05 + 0.3 * low * low * light) * k * groove,
      0.14 + 0.4 * low * k,
      FIRE,
    )
  })
  const front = [
    at(x0, b.y, b.z),
    at(x0, y1, b.z),
    at(x1, y1, b.z),
    at(x1, b.y, b.z),
  ]
  const left = front[0][0]
  const wide = Math.max(1, front[3][0] - left)
  st.fill(front, (x, y) => {
    const u = (x - left) / wide
    const groove = flutes && wide > flutes * 3 ? (u * flutes) % 1 : 0.5
    const dens = groove < 0.3 ? 0.02 : 0.07 + 0.16 * light * Math.abs(u - 0.5)
    st.put(x, y, dens * k * 1.6, 0.14 + 0.32 * k, STONE)
  })
  const edge = 0.18 + 0.5 * k
  st.line(front[0], front[1], edge)
  st.line(front[1], front[2], edge)
  st.line(front[2], front[3], edge)
  st.line(side[1], side[2], edge * 0.8)
}

function pillar(
  st: Stage,
  cam: Camera,
  x: number,
  z: number,
  ms: number,
  heat: number,
) {
  const d = z - cam.z
  if (d < 0.9 || d > 44) return
  const sideways = Math.abs(project(cam, x, 0, z)[0] - cam.cx)
  if (sideways > st.w) return
  const flicker = 0.75 + 0.25 * noise(ms / 90, z * 3 + x)
  block(st, cam, { x, y: 0, z, w: 1.5, h: 0.45, deep: 1.4 }, flicker)
  block(
    st,
    cam,
    { x, y: 0.45, z: z + 0.15, w: 1.05, h: 3.2, deep: 1 },
    flicker,
    4,
  )
  block(st, cam, { x, y: 3.65, z, w: 1.5, h: 0.4, deep: 1.4 }, flicker)
  const top = project(cam, x, 4.05, z + 0.5)
  const unit = cam.f / (d + 0.5)
  flame(
    st,
    top[0],
    top[1],
    unit * 0.62,
    unit * 1.9 * (0.9 + 0.35 * heat),
    ms,
    z * 1.7 + x,
    0.75 + 0.25 * clarity(d),
  )
}

/** The gate behind Cerberus: two towers, a horned lintel and what's beyond. */
function gate(st: Stage, cam: Camera, ms: number, heat: number) {
  const z = GATE_Z
  const at = (x: number, y: number) => project(cam, x, y, z)
  const t = ms / 1000
  const [l, top] = at(-3.3, 6)
  const [r, floor] = at(3.3, 0)
  const span = Math.max(1, r - l)
  const tall = Math.max(1, floor - top)
  st.fill(
    [
      [l, floor],
      [l, top],
      [r, top],
      [r, floor],
    ],
    (x, y) => {
      // A curtain of fire: brightest in the middle, where Cerberus stands
      const u = (x - l) / span - 0.5
      const v = (floor - y) / tall
      const veil = turbulence(u * 7 + 3, v * 3.4 - t * 1.1)
      const lit = clamp(
        (1.15 - Math.abs(u) * 0.8 - v * 0.6) * (0.2 + veil * 1.25) * heat,
      )
      st.put(x, y, lit * 0.85, 0.12 + lit * lit * 0.62, FIRE)
    },
  )
  for (const side of [-1, 1]) {
    block(
      st,
      cam,
      { x: side * 4.1, y: 0, z, w: 1.8, h: 6.6, deep: 1.4 },
      heat,
      3,
    )
    // A horn on each tower
    const horn = [
      at(side * 3.3, 7.1),
      at(side * 5, 7.1),
      at(side * 5.9, 10.2),
      at(side * 4.5, 8.4),
    ]
    st.fill(horn, (x, y) => st.put(x, y, 0.3, 0.4, STONE))
    horn.forEach((p, i) => st.line(p, horn[(i + 1) % 4], 0.72))
  }
  block(st, cam, { x: 0, y: 6, z: z - 0.1, w: 10.4, h: 1.1, deep: 0.1 }, heat)
}

// --- Cerberus -------------------------------------------------------------------

const DOG_W = 7.6

function dog(
  st: Stage,
  cam: Camera,
  ms: number,
  snarl: number,
  shake: number,
  light: number,
) {
  const unit = (cam.f * DOG_W) / 600 / (DOG_Z - cam.z)
  const [ox, floor] = project(cam, 0, 0, DOG_Z)
  const breath = Math.sin(ms / 620)
  // The heads move on their own: that is what makes it look alive
  const move: Record<string, Point> = {
    left: [Math.sin(ms / 900) * 5 - snarl * 8, breath * 4],
    right: [Math.sin(ms / 1040 + 2) * 5 + snarl * 8, -breath * 4],
    center: [0, breath * 3 + snarl * 4],
    mouth: [0, breath * 3 + snarl * 4],
    chest: [0, 0],
  }
  const place = ({ group, pts }: Facet) =>
    pts.map(([x, y]): Point => [
      ox + (x + move[group][0] - 300) * unit,
      floor + (y + move[group][1] - 366) * unit,
    ])
  const facets = buildFacets({ snarl, shake: shake * 1.5 })
  const owner = new Int16Array(st.w * st.h).fill(-1)
  const shapes = facets.map(place)
  shapes.forEach((pts, i) =>
    st.fill(pts, (x, y) => {
      owner[y * st.w + x] = i
    }),
  )
  const groupAt = (x: number, y: number) => {
    const f =
      x < 0 || y < 0 || x >= st.w || y >= st.h ? -1 : owner[y * st.w + x]
    return f < 0 ? '' : facets[f].group
  }
  let [x0, x1, y0, y1] = [st.w, 0, st.h, 0]
  for (const pts of shapes) {
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  }
  const eyes: Point[] = []
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(st.h - 1, y1); y++) {
    // Fire lights it from below
    const under = clamp((y - y0) / Math.max(1, y1 - y0))
    for (
      let x = Math.max(0, Math.floor(x0));
      x <= Math.min(st.w - 1, x1);
      x++
    ) {
      const f = owner[y * st.w + x]
      if (f < 0) continue
      const { v, kind, group } = facets[f]
      if (kind === 'eye') {
        st.put(x, y, 1, 0.82 + 0.18 * snarl, GOLD)
        if ((x + y) % 3 === 0) eyes.push([x, y])
        continue
      }
      if (kind === 'fang') {
        st.put(x, y, 1, 0.55 + 0.35 * light, GOLD)
        continue
      }
      const edge =
        v > 0.05 &&
        (groupAt(x - 1, y) !== group ||
          groupAt(x + 1, y) !== group ||
          groupAt(x, y - 1) !== group)
      if (edge) {
        // The gate's fire rims every head
        st.put(
          x,
          y,
          1,
          0.34 + 0.42 * light + 0.15 * under,
          group === 'chest' ? STONE : FIRE,
        )
        continue
      }
      if (group === 'mouth') {
        st.put(x, y, 0.35 * snarl * under, 0.4 * snarl, FIRE)
        continue
      }
      const at = y * st.w + x
      const seam =
        (x > 0 && owner[at - 1] !== f) || (y > 0 && owner[at - st.w] !== f)
      // The chest melts into the fire below it
      const fade = group === 'chest' ? 0.5 : 1
      const shade = (0.05 + 1.05 * Math.pow(v, 1.35)) * light * fade
      if (seam) st.put(x, y, 0.8 * fade, 0.3 + v * 0.55 * light, STONE)
      else st.put(x, y, shade, 0.24 + v * 0.8 * light, STONE)
    }
  }
  for (const [x, y] of eyes) {
    const near = 1 + Math.round(snarl * 2)
    for (let dy = -near; dy <= near; dy++) {
      for (let dx = -near * 2; dx <= near * 2; dx++) {
        const away = Math.hypot(dx / 2, dy) / (near + 0.5)
        if (
          away < 1 &&
          facets[owner[(y + dy) * st.w + x + dx]]?.kind !== 'eye'
        ) {
          st.glow(x + dx, y + dy, (1 - away) * 0.32, 0.55)
        }
      }
    }
  }
}

// --- Sparks -----------------------------------------------------------------------

function embers(st: Stage, cam: Camera, ms: number) {
  const random = rng(911)
  const deep = 15
  const count = Math.round(st.cols * 1.5)
  for (let i = 0; i < count; i++) {
    const [a, b, c, e] = [random(), random(), random(), random()]
    // They stay where they are in the world, so the flight goes through them
    const z = ((((b * deep - cam.z) % deep) + deep) % deep) + 0.7
    const life = (ms / (3200 + e * 3600) + c) % 1
    const x = (a - 0.5) * 17 + Math.sin(ms / 700 + i) * 0.25
    const [sx, sy] = project(cam, x, -0.2 + life * 7, cam.z + z)
    const fade = Math.sin(life * Math.PI) * (0.7 + 0.3 * Math.sin(ms / 60 + i))
    const near = clamp(1.25 - z / deep)
    const tone = clamp(fade * (0.35 + near * 0.6))
    if (tone < 0.12) continue
    st.glow(sx, sy, 1, tone)
    if (z < 4.5) {
      st.glow(sx + 1, sy, 1, tone * 0.9)
      st.glow(sx, sy + 1, 1, tone * 0.7)
      st.glow(sx + 1, sy + 1, 1, tone * 0.6)
    }
  }
}

/** What the roar throws out: a ring of heat and a burst of sparks. */
function blast(st: Stage, from: Point, age: number, unit: number) {
  if (age < 0 || age > 1700) return
  const k = age / 1700
  const radius = easeOut(k) * st.w * 0.62
  for (let i = 0; i < 720; i++) {
    const angle = (i / 720) * Math.PI * 2
    const jag = noise(i / 9, age / 160) * 7
    const r = radius + jag
    st.glow(
      from[0] + Math.cos(angle) * r,
      from[1] + Math.sin(angle) * r * 0.55,
      0.9 * (1 - k),
      0.75 * (1 - k),
    )
  }
  const random = rng(31)
  for (let i = 0; i < 130; i++) {
    const angle = random() * Math.PI * 2
    const speed = (14 + random() * 62) * unit
    const go = easeOut(clamp(k * (0.9 + random() * 0.5)))
    const x = from[0] + Math.cos(angle) * speed * go * 1.5
    const y = from[1] + Math.sin(angle) * speed * go * 0.8 + 30 * unit * k * k
    const tone = clamp((1 - k) * 1.15)
    st.glow(x, y, 1, tone)
    if (i % 3 === 0)
      st.glow(x - Math.cos(angle) * 1.5, y - Math.sin(angle), 1, tone * 0.6)
  }
}

// --- The title ----------------------------------------------------------------------

const TITLE = 'CERBERUS V2'
const LEAD = 'WELCOME TO THE UNDERWORLD'

function title(st: Stage, ms: number, top: number, size: number) {
  const { dots, width, height } = titleDots(TITLE, size)
  const left = Math.round((st.w - width) / 2)
  const age = ms - U.title
  const shown = clamp(age / 500)
  // The floor goes dark behind it
  for (let y = Math.max(0, top - 12); y < st.h; y++) {
    for (let x = 0; x < st.w; x++) {
      const out = Math.max(left - 8 - x, x - (left + width + 8), 0) / 18
      const up = clamp((y - (top - 12)) / 9)
      const k = 1 - 0.93 * shown * up * clamp(1 - out)
      st.dens[y * st.w + x] *= k
    }
  }
  if (age < 0) return
  // Fire comes off the letters
  for (let i = 0; i < TITLE.length; i++) {
    if (TITLE[i] === ' ') continue
    const land = age - i * 55
    const wild = clamp(1 - (land - 250) / 1500)
    const x = left + ((i + 0.5) / TITLE.length) * width
    if (land > 120)
      flame(
        st,
        x,
        top + 4,
        size * 0.62,
        7 + wild * 16,
        ms,
        i * 5.3,
        0.62 + wild * 0.4,
      )
  }
  const sheen = ((ms - U.title) % 5200) / 1100
  for (const dot of dots) {
    const k = clamp((age - dot.letter * 55) / 460)
    if (k <= 0) continue
    // They drop out of the dark, glowing, and cool down
    const drop = (1 - easeOutBack(k)) * -26
    const hot = clamp(1 - (age - dot.letter * 55) / 1500)
    const x = left + dot.x
    const y = top + dot.y + drop
    if (dot.depth) {
      st.put(
        x,
        y,
        0.95 - dot.depth * 0.2,
        0.34 - dot.depth * 0.07 + hot * 0.4,
        FIRE,
      )
    } else {
      const fall = dot.y / (height - DEPTH)
      const near = 1 - Math.abs(dot.x / width - dot.y / width - sheen) * 14
      st.put(
        x,
        y,
        1,
        clamp(0.86 - fall * 0.5 + hot * 0.5 + clamp(near) * 0.4),
        GOLD,
      )
    }
  }
}

// --- Frame --------------------------------------------------------------------------

/** The roar at `ms`: the pose, the shake and how long ago it began. */
export function roarAt(ms: number) {
  const age = ms - U.roar
  if (age < 0) return { snarl: 0, shake: 0, age: -1, first: true }
  const since = age % U.again
  const first = age < U.again
  const hold = first ? 1500 : 800
  const snarl =
    since < 260
      ? easeOut(since / 260)
      : since < hold
        ? 1
        : 1 - easeInOut((since - hold) / 600)
  const shake =
    since < hold * 0.7 ? [3, -3, 2, -2, 1, -1][Math.floor(since / 50) % 6] : 0
  return { snarl, shake, age: since, first }
}

export function underworldFrame({
  cols,
  rows,
  ms: clock,
}: {
  cols: number
  rows: number
  ms: number
}): Line[] {
  // After the flight, half the frames look the same: less for a terminal to draw
  const ms = clock > U.flight + 3000 ? Math.floor(clock / 83) * 83 : clock
  const st = new Stage(cols, rows)
  const roar = roarAt(ms)
  const kick = roar.first ? 1 : 0.35
  const arrive = clamp(ms / U.flight)
  // Fast down the avenue, then a slow stop in front of Cerberus
  const fly = 1 - Math.pow(1 - arrive, 2.6)
  const settled = clamp((ms - U.flight * 0.7) / 2500)
  const jolt = roar.shake * kick * 0.45
  const f = Math.min(st.h * 0.92, st.w * 0.5)
  const cam: Camera = {
    x:
      Math.sin(ms / 2900) * 0.42 * settled +
      Math.sin(arrive * 7) * 0.5 * (1 - arrive),
    y: 1.55 + Math.sin(ms / 2100) * 0.07 + 1.5 * (1 - fly) * (1 - fly),
    z: START_Z + (END_Z - START_Z) * fly + Math.sin(ms / 4100) * 0.16 * settled,
    f,
    cx: st.w / 2 + jolt * 1.4,
    cy: st.h * 0.53 + jolt * 0.5,
  }
  const flicker = 0.88 + 0.12 * noise(ms / 130, 5)
  const heat = flicker * (0.72 + 0.28 * arrive) + roar.snarl * 0.4 * kick
  sky(st, cam, ms, heat)
  stalactites(st, cam)
  ground(st, cam, ms, heat)
  gate(st, cam, ms, heat)
  const far = PILLARS.filter((z) => z > DOG_Z).toReversed()
  const near = PILLARS.filter((z) => z <= DOG_Z).toReversed()
  const both = (z: number) => {
    pillar(st, cam, -PILLAR_X, z, ms, heat)
    pillar(st, cam, PILLAR_X, z, ms, heat)
  }
  far.forEach(both)
  const light = 0.35 + 0.35 * arrive + 0.15 * flicker + 0.35 * roar.snarl
  dog(st, cam, ms, roar.snarl, roar.shake * kick, Math.min(1.1, light))
  // Fire in front of its chest: Cerberus rises out of it
  const [mx, floor] = project(cam, 0, 0, DOG_Z - 0.4)
  const unit = cam.f / (DOG_Z - cam.z)
  for (let i = -4; i <= 4; i++) {
    flame(
      st,
      mx + i * unit * 0.62,
      floor + 2,
      unit * 0.52,
      unit * (1.5 - Math.abs(i) * 0.08 + roar.snarl * 0.6),
      ms,
      i * 3.7 + 60,
      0.9,
    )
  }
  near.forEach(both)
  embers(st, cam, ms)
  blast(st, project(cam, 0, 1.7, DOG_Z), roar.first ? roar.age : -1, unit / 14)

  // The widest letters that fit
  let wide = 17
  while (wide > 9 && titleDots(TITLE, wide).width > st.w - 12) wide--
  const top = st.h - CAP - DEPTH - 3
  title(st, ms, top, wide)
  // It opens from black
  const open = easeOut(ms / 900)

  const lead = ms >= U.title + 500 ? [...LEAD].join(' ') : ''
  const leadRow = Math.floor(top / 4) - 2
  const leadLeft = Math.floor((cols - lead.length) / 2)
  const leadColor =
    RAMPS[GOLD][Math.round(20 * clamp((ms - U.title - 500) / 700) * 0.7)]
  return Array.from({ length: rows }, (_, r) => {
    const line: Line = []
    for (let c = 0; c < cols; c++) {
      if (r === leadRow && c >= leadLeft && c < leadLeft + lead.length) {
        push(line, lead[c - leadLeft], leadColor, true)
        continue
      }
      const [char, color] = cell(st, c, r, open)
      push(line, char, color)
    }
    return line
  })
}

/** A low wall of fire, edge to edge: `rows` tall, risen by `k` (0–1). */
export function fireLine(
  cols: number,
  rows: number,
  ms: number,
  k = 1,
): Line[] {
  const st = new Stage(cols, rows)
  const t = ms / 1000
  for (let x = 0; x < st.w; x++) {
    // It lights from the middle outward, and dies away toward the sides
    const out = Math.abs(x / st.w - 0.5) * 2
    const lit = clamp((k * 1.35 - out) * 5) * (1 - out * out * 0.75)
    for (let y = 0; y < st.h; y++) {
      const v = 1 - (y + 0.5) / st.h
      const lick = turbulence(x * 0.13, v * 1.7 * (rows / 3) - t * 1.9)
      const tall = noise(x * 0.045 + t * 0.35, 12) * 0.7 + 0.45
      const heat = clamp((1.25 - v / tall + (lick - 0.5) * 1.9) * lit)
      if (heat > 0.05) {
        st.put(
          x,
          y,
          heat * 0.95,
          0.12 + heat * heat * 0.62 * (1 - v * 0.5),
          FIRE,
        )
      }
    }
  }
  return toLines(st)
}

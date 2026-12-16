/**
 * The logo as a rig: `buildFacets({ snarl, shake })` returns the faceted
 * three-headed dog, with the center head posed between calm (0) and a full
 * snarl (1). Facets are in paint order, in the logo's 600-unit SVG space.
 */

export type Point = [number, number]

export interface Facet {
  /** `left`, `right`, `center`, `mouth` or `chest`. */
  group: string
  pts: Point[]
  /** How much light the facet catches, 0–1. */
  v: number
  /** Eyes glow and fangs stay solid. */
  kind?: 'eye' | 'fang'
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const L = (a: Point, b: Point, k: number): Point => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
]
const ease = (k: number) => k * k * (3 - 2 * k)

function sideHead(out: Facet[], light: number, mirror: boolean, group: string) {
  const P: Record<string, Point> = {
    earTip: [150, 34],
    earFront: [128, 112],
    earBack: [200, 118],
    crown: [176, 104],
    back: [246, 150],
    brow: [120, 146],
    bridge: [64, 172],
    nose: [16, 190],
    lip: [30, 210],
    corner: [116, 216],
    jawTip: [58, 236],
    jawBack: [158, 262],
    neckF: [178, 330],
    neckB: [262, 336],
    cheek: [176, 190],
  }
  const m = (pts: Point[]): Point[] =>
    mirror ? pts.map(([x, y]) => [600 - x, y]) : pts
  const f = (names: string[], v: number) =>
    out.push({ group, pts: m(names.map((n) => P[n])), v: v * light })
  const p = (pts: Point[], v: number, kind?: Facet['kind']) =>
    out.push({ group, pts: m(pts), v, kind })
  f(['earTip', 'earFront', 'crown'], 0.82)
  f(['earTip', 'crown', 'earBack'], 0.28)
  f(['crown', 'earBack', 'back', 'cheek'], 0.5)
  f(['earFront', 'crown', 'cheek', 'brow'], 0.72)
  f(['brow', 'cheek', 'corner'], 0.46)
  f(['earFront', 'brow', 'bridge'], 0.92)
  f(['brow', 'bridge', 'corner'], 0.64)
  f(['bridge', 'nose', 'lip', 'corner'], 0.56)
  f(['cheek', 'back', 'jawBack', 'corner'], 0.34)
  f(['corner', 'jawTip', 'jawBack'], 0.24)
  f(['back', 'jawBack', 'neckF', 'neckB'], 0.16)
  p([P.lip, P.corner, P.jawTip], 0.02)
  p(
    [
      [8, 184],
      [30, 180],
      [28, 200],
      [10, 200],
    ],
    0.04,
  )
  p(
    [
      [100, 160],
      [140, 150],
      [130, 160],
    ],
    1,
    'eye',
  )
  p(
    [
      [60, 207],
      [66, 222],
      [71, 208],
    ],
    0.96,
    'fang',
  )
  p(
    [
      [90, 212],
      [95, 226],
      [100, 213],
    ],
    0.9,
    'fang',
  )
}

function centerHead(out: Facet[], snarl: number, shake: number) {
  const k = ease(Math.max(0, Math.min(1, snarl)))
  const sx = shake // horizontal jitter in SVG units
  // Calm → snarl poses
  const C: Record<string, Point> = {
    earLT: L([232, 14], [216, 34], k),
    earLO: [208, 146],
    earLI: L([270, 100], [266, 104], k),
    earRT: L([368, 14], [384, 34], k),
    earRO: [392, 146],
    earRI: L([330, 100], [334, 104], k),
    crown: L([300, 90], [300, 96], k),
    browL: L([256, 164], [262, 174], k),
    browR: L([344, 164], [338, 174], k),
    browC: L([300, 152], [300, 164], k),
    cheekL: L([218, 206], [214, 210], k),
    cheekR: L([382, 206], [386, 210], k),
    snoutT: L([300, 204], [300, 196], k), // muzzle wrinkles up
    muzL: L([274, 218], [270, 214], k),
    muzR: L([326, 218], [330, 214], k),
    nose: L([300, 262], [300, 256], k),
    lipL: L([280, 268], [264, 258], k),
    lipR: L([320, 268], [336, 258], k), // lips pull back
    jawL: L([248, 266], [244, 280], k),
    jawR: L([352, 266], [356, 280], k),
    chin: L([300, 310], [300, 344], k), // jaw drops
  }
  for (const key in C) C[key] = [C[key][0] + sx, C[key][1]]
  const g = 'center'
  const f = (names: string[], v: number) =>
    out.push({ group: g, pts: names.map((n) => C[n]), v })
  const p = (pts: Point[], v: number, kind?: Facet['kind']) =>
    out.push({ group: g, pts: pts.map(([x, y]) => [x + sx, y]), v, kind })
  f(['earLT', 'earLO', 'earLI'], 0.9)
  p([L([238, 44], [226, 58], k), [228, 128], [262, 106]], 0.2)
  f(['earRT', 'earRI', 'earRO'], 0.46)
  p([L([362, 44], [374, 58], k), [372, 128], [338, 106]], 0.1)
  f(['earLI', 'crown', 'browC', 'browL'], 0.8)
  f(['crown', 'earRI', 'browR', 'browC'], 0.55)
  f(['earLO', 'earLI', 'browL', 'cheekL'], 0.66)
  f(['earRI', 'earRO', 'cheekR', 'browR'], 0.34)
  f(['browC', 'browL', 'muzL', 'snoutT'], 0.94)
  f(['browC', 'snoutT', 'muzR', 'browR'], 0.68)
  f(['browL', 'cheekL', 'jawL', 'muzL'], 0.52)
  f(['browR', 'muzR', 'jawR', 'cheekR'], 0.28)
  f(['snoutT', 'muzL', 'lipL', 'nose'], 0.86)
  f(['snoutT', 'nose', 'lipR', 'muzR'], 0.6)
  f(['muzL', 'jawL', 'chin', 'lipL'], 0.38)
  f(['muzR', 'lipR', 'chin', 'jawR'], 0.2)
  // Snarl: wrinkle across the muzzle bridge
  if (k > 0.2) {
    const w = (k - 0.2) / 0.8
    p(
      [
        [282, 206 - 4 * w],
        [300, 200 - 4 * w],
        [318, 206 - 4 * w],
        [300, 203 - 3 * w],
      ],
      0.3,
    )
  }
  // Mouth: opens into a dark void with fangs
  if (k > 0.04) {
    const nb = [C.nose[0], C.nose[1] + 4]
    out.push({
      group: 'mouth',
      v: 0.02,
      pts: [
        [C.lipL[0], C.lipL[1]],
        [nb[0], nb[1]],
        [C.lipR[0], C.lipR[1]],
        [316 + sx, 268 + 50 * k],
        [300 + sx, 272 + 60 * k],
        [284 + sx, 268 + 50 * k],
      ],
    })
    const fl = 4 + 22 * k // upper fang length
    p(
      [
        [C.lipL[0] + 5 - sx, C.lipL[1] + 1],
        [C.lipL[0] + 10 - sx, C.lipL[1] + fl],
        [C.lipL[0] + 15 - sx, C.lipL[1] + 3],
      ],
      1,
      'fang',
    )
    p(
      [
        [C.lipR[0] - 5 - sx, C.lipR[1] + 1],
        [C.lipR[0] - 10 - sx, C.lipR[1] + fl],
        [C.lipR[0] - 15 - sx, C.lipR[1] + 3],
      ],
      1,
      'fang',
    )
    if (k > 0.45) {
      const lf = 12 * ((k - 0.45) / 0.55) // lower fangs rise
      p(
        [
          [287, 300 + 30 * k],
          [291, 300 + 30 * k - lf],
          [295, 300 + 30 * k],
        ],
        0.97,
        'fang',
      )
      p(
        [
          [313, 300 + 30 * k],
          [309, 300 + 30 * k - lf],
          [305, 300 + 30 * k],
        ],
        0.97,
        'fang',
      )
    }
  }
  // Nose
  p(
    [
      [C.nose[0] - 16 - sx, C.nose[1] - 14],
      [C.nose[0] + 16 - sx, C.nose[1] - 14],
      [C.nose[0] - sx, C.nose[1] + 4],
    ],
    0.03,
  )
  // Eyes narrow into slits as it snarls
  p(
    [
      [246, 170 + 2 * k],
      [294, 180 + 1 * k],
      [262, 186 - 1.5 * k],
    ],
    1,
    'eye',
  )
  p(
    [
      [354, 170 + 2 * k],
      [306, 180 + 1 * k],
      [338, 186 - 1.5 * k],
    ],
    1,
    'eye',
  )
}

export function buildFacets({
  snarl = 0,
  shake = 0,
}: { snarl?: number; shake?: number } = {}): Facet[] {
  const out: Facet[] = []
  out.push({
    group: 'chest',
    pts: [
      [150, 420],
      [210, 300],
      [300, 316],
      [300, 420],
    ],
    v: 0.14,
  })
  out.push({
    group: 'chest',
    pts: [
      [450, 420],
      [390, 300],
      [300, 316],
      [300, 420],
    ],
    v: 0.08,
  })
  out.push({
    group: 'chest',
    pts: [
      [210, 300],
      [300, 316],
      [390, 300],
      [300, 296],
    ],
    v: 0.2,
  })
  sideHead(out, 0.78, false, 'left')
  sideHead(out, 0.5, true, 'right')
  centerHead(out, snarl, shake)
  return out
}

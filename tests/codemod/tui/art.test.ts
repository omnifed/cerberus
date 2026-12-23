import {
  COMPACT_ROWS,
  Canvas,
  LOGO_COLS,
  SPLASH_ROWS,
  SPLASH_TIMELINE as T,
  WORDMARK,
  buildFacets,
  hexToRgb,
  lineWidth,
  makeSnarls,
  plain,
  renderLogo,
  snarlAt,
  splashFrame,
  toAnsi,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'

const centerX = (snarl: number, shake = 0) =>
  buildFacets({ snarl, shake })
    .filter((f) => f.group === 'center')
    .flatMap((f) => f.pts.map(([x]) => x))
    .reduce((a, b) => a + b, 0)

describe('buildFacets', () => {
  test('poses the center head from calm to a full snarl', () => {
    const calm = buildFacets()
    const snarl = buildFacets({ snarl: 1 })
    expect(calm.some((f) => f.group === 'mouth')).toBe(false)
    expect(snarl.some((f) => f.group === 'mouth')).toBe(true)
    // Lower fangs rise only past the middle of the snarl
    const fangs = (k: number) =>
      buildFacets({ snarl: k }).filter((f) => f.kind === 'fang').length
    expect(fangs(0)).toBe(4)
    expect(fangs(0.3)).toBe(6)
    expect(fangs(1)).toBe(8)
    // Snarl wrinkle across the muzzle
    expect(snarl.length).toBeGreaterThan(buildFacets({ snarl: 0.1 }).length)
  })

  test('shake moves the center head sideways', () => {
    expect(centerX(1, 3) - centerX(1)).toBeGreaterThan(0)
    expect(centerX(1, -3) - centerX(1)).toBeLessThan(0)
  })

  test('the side heads mirror each other', () => {
    const facets = buildFacets()
    const left = facets.filter((f) => f.group === 'left')
    const right = facets.filter((f) => f.group === 'right')
    expect(right.map((f) => f.pts.map(([x, y]) => [600 - x, y]))).toEqual(
      left.map((f) => f.pts),
    )
  })
})

describe('renderLogo', () => {
  const lit = (cells: ReturnType<typeof renderLogo>) =>
    cells.flat().filter(([, color]) => color).length

  test('draws braille cells in the amber ramp, eyes marked', () => {
    const cells = renderLogo()
    expect(cells).toHaveLength(18)
    expect(cells.every((line) => line.length === LOGO_COLS)).toBe(true)
    expect(lit(cells)).toBeGreaterThan(400)
    const eyes = cells.flat().filter(([, , kind]) => kind === 'eye')
    expect(eyes.length).toBeGreaterThan(0)
    for (const [char, color] of cells.flat()) {
      if (!color) expect(char).toBe(' ')
      else expect(color).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  test('reveals from the center outward', () => {
    expect(lit(renderLogo({ reveal: 0 }))).toBe(0)
    const half = lit(renderLogo({ reveal: 0.5 }))
    expect(half).toBeGreaterThan(0)
    expect(half).toBeLessThan(lit(renderLogo()))
  })

  test('takes its width and ramp from the options', () => {
    const cells = renderLogo({
      cols: 32,
      stops: [
        [0, '#000000'],
        [1, '#ffffff'],
      ],
    })
    expect(cells[0]).toHaveLength(32)
    expect(cells.flat().some(([, c]) => c && /^#(.)\1\1\1\1\1$/.test(c))).toBe(
      true,
    )
  })
})

describe('snarls', () => {
  test('first at 3.3s, then every 4 to 9 seconds, from the seed', () => {
    const snarls = makeSnarls(7)
    expect(snarls[0]).toBe(T.firstSnarl)
    for (let i = 1; i < snarls.length; i++) {
      const gap = snarls[i] - snarls[i - 1]
      expect(gap).toBeGreaterThanOrEqual(4000)
      expect(gap).toBeLessThan(9000)
    }
    expect(makeSnarls(7)).toEqual(snarls)
    expect(makeSnarls(8)).not.toEqual(snarls)
    expect(makeSnarls()).toEqual(snarls)
  })

  test('opens, holds with a shake, then closes', () => {
    const at = [1000]
    expect(snarlAt(999, at)).toEqual({ snarl: 0, shake: 0 })
    expect(snarlAt(1110, at).snarl).toBeGreaterThan(0.5)
    expect(snarlAt(1250, at)).toEqual({ snarl: 1, shake: 3 })
    expect(snarlAt(1700, at)).toEqual({ snarl: 1, shake: 0 })
    const closing = snarlAt(1000 + 220 + 760 + 210, at).snarl
    expect(closing).toBeGreaterThan(0)
    expect(closing).toBeLessThan(1)
    expect(snarlAt(3000, at)).toEqual({ snarl: 0, shake: 0 })
  })
})

describe('Canvas', () => {
  const glow = { color: '#eca64b', page: '#0e0d0c' }
  const light = (color?: string) =>
    color ? hexToRgb(color).reduce((a, b) => a + b, 0) : 0
  /** The tint behind each cell. */
  const tints = (cv: Canvas) =>
    cv.lines().map((line) => line.flatMap((s) => [...s.text].map(() => s.bg)))

  test('light is strongest at its center and stops at its edge', () => {
    const cv = new Canvas(21, 9, glow)
    cv.shine({ x: 21, y: 18, rx: 16, up: 12, strength: 0.3 })
    const row = tints(cv)[4].map(light)
    expect(Math.max(...row)).toBe(row[10])
    for (let c = 1; c <= 10; c++)
      expect(row[c]).toBeGreaterThanOrEqual(row[c - 1])
    expect(row).toEqual(row.toReversed())
    expect(row[0]).toBe(0)
    expect(tints(cv)[0].every((bg) => bg === undefined)).toBe(true)
  })

  test('it can reach further up than down, with a softer edge', () => {
    const at = (fall?: number) => {
      const cv = new Canvas(1, 9, glow)
      cv.shine({ x: 1, y: 18, rx: 8, up: 16, down: 5, strength: 0.3, fall })
      return tints(cv).map(([bg]) => light(bg))
    }
    const [even, soft] = [at(), at(2)]
    expect(even[2]).toBeGreaterThan(0)
    expect(even[6]).toBe(0)
    expect(soft[4]).toBe(even[4])
    expect(soft[2]).toBeLessThan(even[2])
  })

  test('it never changes the dots, and needs a glow color', () => {
    const draw = (cv: Canvas) => {
      cv.plot(3, 3, '#ffffff')
      cv.shine({ x: 3, y: 3, rx: 9, up: 9, strength: 0.3 })
      return cv
    }
    const lit = draw(new Canvas(4, 2, glow))
    const dark = draw(new Canvas(4, 2))
    expect(lit.cells()).toEqual(dark.cells())
    expect(tints(dark).flat().some(Boolean)).toBe(false)
  })

  test('drops dots and stamps outside it', () => {
    const cv = new Canvas(2, 1)
    cv.plot(-3, 0, '#ffffff')
    cv.plot(9, 0, '#ffffff')
    cv.stamp([[['⣿', '#ffffff']]], 5, 5)
    expect(cv.lines()).toEqual([[{ text: '  ', fg: undefined }]])
  })
})

describe('splashFrame', () => {
  const text = (lines: ReturnType<typeof splashFrame>) =>
    lines.map(plain).join('\n')
  const wordmarkRows = WORDMARK.chars.map((row) => row.trimEnd())

  test('is a pure function of time', () => {
    for (const ms of [0, 700, 1500, 4000, 9000]) {
      expect(splashFrame({ width: 100, ms })).toEqual(
        splashFrame({ width: 100, ms }),
      )
    }
    expect(text(splashFrame({ width: 100, ms: 5000, seed: 1 }))).not.toBe(
      text(splashFrame({ width: 100, ms: 5000, seed: 2 })),
    )
  })

  test('fills the width, at full and compact height', () => {
    for (const width of [80, 133]) {
      const full = splashFrame({ width, ms: 2000 })
      const compact = splashFrame({ width, ms: 2000, logo: false })
      expect(full).toHaveLength(SPLASH_ROWS)
      expect(compact).toHaveLength(COMPACT_ROWS)
      for (const line of [...full, ...compact]) {
        expect(lineWidth(line)).toBe(width)
      }
    }
  })

  test('the whole wordmark fits an 80-column window', () => {
    expect([...WORDMARK.chars[0]].length).toBeLessThanOrEqual(78)
    const still = text(splashFrame({ width: 80, ms: 0, still: true }))
    for (const row of wordmarkRows) expect(still).toContain(row)
  })

  test('starts dark and settles on the logo and the wordmark', () => {
    expect(text(splashFrame({ width: 100, ms: 0 })).trim()).toBe('')
    const still = text(splashFrame({ width: 100, ms: 0, still: true }))
    for (const row of wordmarkRows) expect(still).toContain(row)
    const compact = text(
      splashFrame({ width: 100, ms: 0, still: true, logo: false }),
    )
    for (const row of wordmarkRows) expect(compact).toContain(row)
    // The compact splash has no dog: only the wordmark is drawn
    expect(compact.replace(/\s/g, '').length).toBe(
      wordmarkRows.join('').replace(/\s/g, '').length,
    )
  })

  test('the wordmark rises letter by letter', () => {
    // Solid cells are letters: embers are one to three dots
    const solid = (ms: number, from = 0, to = 100) =>
      splashFrame({ width: 100, ms, logo: false })
        .slice(3, 9)
        .map((line) => plain(line).slice(from, to))
        .join('')
        .split('⣿').length - 1
    expect(solid(T.riseStart)).toBe(0)
    // The left letters lead
    const rising = T.riseStart + 500
    expect(solid(rising, 0, 50)).toBeGreaterThan(solid(rising, 50, 100))
    // The right letters are still rising (the left ones may overshoot, so
    // count the trailing half)
    expect(solid(rising, 50, 100)).toBeLessThan(solid(4000, 50, 100))
  })

  test('the threshold glows while letters break through, then fades', () => {
    const threshold = (ms: number) =>
      plain(splashFrame({ width: 100, ms, logo: false })[9])
    expect(threshold(T.riseStart + 300)).toContain('⠒⠒⠒')
    expect(threshold(6000)).not.toContain('⠒⠒⠒')
  })

  test('light comes up with the letters and with the snarl, then goes', () => {
    const lit = (ms: number, logo = true) =>
      splashFrame({ width: 100, ms, logo, snarls: [3300] }).map((line) =>
        line.some((s) => s.bg),
      )
    expect(lit(T.riseStart - 300)).not.toContain(true)
    // Around the wordmark while it rises
    const rise = lit(T.riseStart + 500)
    expect(rise.slice(20, 28)).toContain(true)
    expect(rise.slice(0, 12)).not.toContain(true)
    expect(lit(T.riseStart + 500, false)).toContain(true)
    // Settled: dark again
    expect(lit(3200)).not.toContain(true)
    // Around the eyes at the snarl, and not on the wordmark
    const snarl = lit(3700)
    expect(snarl.slice(6, 14)).toContain(true)
    expect(snarl.slice(20)).not.toContain(true)
    expect(lit(5500)).not.toContain(true)
  })

  test('the light stays darker than every dot in front of it', () => {
    const sum = (hex: string) => hexToRgb(hex).reduce((a, b) => a + b, 0)
    let brightest = 0
    for (let ms = 600; ms < 4600; ms += 100) {
      for (const s of splashFrame({ width: 100, ms }).flat()) {
        if (s.bg) brightest = Math.max(brightest, sum(s.bg))
      }
    }
    expect(brightest).toBeGreaterThan(0)
    expect(brightest).toBeLessThan(sum('#8e642d'))
  })

  test('the snarl changes the logo, the shine sweeps the wordmark', () => {
    const snarls = [3000]
    const logo = (ms: number) =>
      splashFrame({ width: 100, ms, snarls }).slice(1, 19).map(plain)
    expect(logo(3600)).not.toEqual(logo(2600))
    const colors = (ms: number) =>
      splashFrame({ width: 100, ms, logo: false })
        .slice(3, 9)
        .map((line) => toAnsi(line, 'truecolor'))
    expect(colors(T.firstShine + 400)).not.toEqual(
      colors(T.firstShine + T.shineDur + 100),
    )
  })

  test('frames stay the same as the approved design', () => {
    // A digest of the whole timeline. The port was checked cell by cell
    // against packages/codemod/prototype before it was deleted; the
    // wordmark has been Unbounded Black since (#2896), with OKLab blends,
    // the glow and ember trails since #2899.
    const hash = createHash('sha256')
    for (const logo of [true, false]) {
      for (let ms = 0; ms <= 12000; ms += 250) {
        for (const line of splashFrame({ width: 120, ms, logo })) {
          hash.update(toAnsi(line, 'truecolor'))
        }
      }
    }
    expect(hash.digest('hex')).toMatchSnapshot()
    expect(
      text(splashFrame({ width: 90, ms: 0, still: true })),
    ).toMatchSnapshot()
  })
})

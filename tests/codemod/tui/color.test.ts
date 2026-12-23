import {
  ANSI16,
  colorCode,
  detectColorDepth,
  hexToRgb,
  mix,
  mixSrgb,
  seg,
  toAnsi,
  toAnsi16,
  toAnsi256,
  TOKENS,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'

describe('detectColorDepth', () => {
  test.each([
    [{ FORCE_COLOR: '3', TERM: 'dumb' }, 'truecolor'],
    [{ FORCE_COLOR: '2', COLORTERM: 'truecolor' }, 'ansi256'],
    [{ FORCE_COLOR: '1', COLORTERM: 'truecolor' }, 'ansi16'],
    [{ FORCE_COLOR: 'true' }, 'ansi16'],
    [{ FORCE_COLOR: '' }, 'ansi16'],
    [{ COLORTERM: 'truecolor' }, 'truecolor'],
    [{ COLORTERM: '24BIT' }, 'truecolor'],
    [{ WT_SESSION: 'abc' }, 'truecolor'],
    [{ TERM_PROGRAM: 'iTerm.app' }, 'truecolor'],
    [{ TERM_PROGRAM: 'vscode' }, 'truecolor'],
    [{ TERM_PROGRAM: 'ghostty' }, 'truecolor'],
    [{ TERM: 'xterm-kitty' }, 'truecolor'],
    [{ TERM: 'alacritty' }, 'truecolor'],
    [{ TERM: 'xterm-direct' }, 'truecolor'],
    [{ TERM: 'tmux-24bit' }, 'truecolor'],
    [{ TERM: 'xterm-256color' }, 'ansi256'],
    [{ TERM: 'screen-256colour' }, 'ansi256'],
    [{ TERM_PROGRAM: 'Apple_Terminal', TERM: 'xterm-256color' }, 'ansi256'],
    [{ TERM_PROGRAM: 'Apple_Terminal' }, 'ansi256'],
    [{ TERM: 'xterm' }, 'ansi16'],
    [{}, 'ansi16'],
  ] as const)('%o → %s', (env, depth) => {
    expect(detectColorDepth(env, 'linux')).toBe(depth)
  })

  test('Windows consoles show 24-bit color', () => {
    expect(detectColorDepth({}, 'win32')).toBe('truecolor')
    expect(detectColorDepth({ FORCE_COLOR: '1' }, 'win32')).toBe('ansi16')
  })

  test('defaults to the running platform', () => {
    expect(['truecolor', 'ansi16']).toContain(detectColorDepth({}))
  })
})

describe('mix', () => {
  test('ends on its own colors, however far past them', () => {
    expect(mix('#eca64b', '#0e0d0c', 0)).toBe('#eca64b')
    expect(mix('#eca64b', '#0e0d0c', -1)).toBe('#eca64b')
    expect(mix('#eca64b', '#0e0d0c', 1)).toBe('#0e0d0c')
    expect(mix('#eca64b', '#0e0d0c', 2)).toBe('#0e0d0c')
  })

  test('blends in OKLab', () => {
    // Halfway in OKLab lightness, from the CSS Color 4 reference numbers
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#636363')
    // sRGB blue to white goes through a purple-gray; OKLab stays lighter blue
    expect(mix('#0000ff', '#ffffff', 0.5)).not.toBe('#8080ff')
    for (const channel of hexToRgb(mix('#00ff00', '#ff00ff', 0.5))) {
      expect(channel).toBeGreaterThanOrEqual(0)
      expect(channel).toBeLessThanOrEqual(255)
    }
  })

  test('steps evenly from dark to light', () => {
    const steps = Array.from({ length: 11 }, (_, i) =>
      hexToRgb(mix('#0e0d0c', '#eca64b', i / 10)),
    )
    for (let i = 1; i < steps.length; i++) {
      for (const channel of [0, 1, 2]) {
        expect(steps[i][channel]).toBeGreaterThan(steps[i - 1][channel])
      }
      // Amber all the way down
      expect(steps[i][0]).toBeGreaterThan(steps[i][1])
      expect(steps[i][1]).toBeGreaterThan(steps[i][2])
    }
  })

  test('remembers no more colors than it needs', () => {
    const before = [mix('#123456', '#eca64b', 0.3), toAnsi256('#123456')]
    for (let i = 0; i < 5000; i++) {
      const hex = `#${i.toString(16).padStart(6, '0')}`
      mix(hex, '#ffffff', 0.5)
      toAnsi256(hex)
    }
    expect([mix('#123456', '#eca64b', 0.3), toAnsi256('#123456')]).toEqual(
      before,
    )
  })

  test('mixSrgb blends as a CSS gradient does', () => {
    expect(mixSrgb('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixSrgb('#0000ff', '#ffffff', 0.5)).toBe('#8080ff')
    expect(mixSrgb('#000000', '#ffffff', 2)).toBe('#ffffff')
  })
})

describe('toAnsi256', () => {
  test('pure colors land on the cube', () => {
    expect(toAnsi256('#000000')).toBe(16)
    expect(toAnsi256('#ffffff')).toBe(231)
    expect(toAnsi256('#ff0000')).toBe(196)
    expect(toAnsi256('#00ff00')).toBe(46)
    expect(toAnsi256('#0000ff')).toBe(21)
  })

  test('grays prefer the gray ramp', () => {
    expect(toAnsi256('#808080')).toBe(244)
    expect(toAnsi256('#0e0d0c')).toBe(233)
    expect(toAnsi256('#f4f3f2')).toBe(255)
  })

  test('the theme amber stays amber', () => {
    const code = toAnsi256('#eca64b')
    expect(code).toBeGreaterThanOrEqual(16)
    expect(code).toBeLessThan(232)
    // r > g > b in the cube
    const n = code - 16
    const [r, g, b] = [Math.floor(n / 36), Math.floor(n / 6) % 6, n % 6]
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(b)
  })

  test('mid ambers do not turn pink', () => {
    // Channel by channel these were #875f5f and #d7875f
    for (const amber of ['#9a6c31', '#c98d40', '#d49543']) {
      expect((toAnsi256(amber) - 16) % 6).toBe(0) // no blue in it
    }
  })
})

describe('toAnsi16', () => {
  test('picks by role', () => {
    expect(toAnsi16('#ffd27a')).toBe(ANSI16.brightYellow)
    expect(toAnsi16('#b8742a')).toBe(ANSI16.yellow)
    expect(toAnsi16('#4a2e10')).toBe(ANSI16.gray)
    expect(toAnsi16('#ffffff')).toBe(ANSI16.brightWhite)
    expect(toAnsi16('#a8a6a4')).toBe(ANSI16.white)
    expect(toAnsi16('#4a4846')).toBe(ANSI16.gray)
    expect(toAnsi16('#0e0d0c')).toBe(ANSI16.black)
  })
})

describe('colorCode', () => {
  test('one code per depth and layer', () => {
    expect(colorCode('#eca64b', 'truecolor')).toBe('38;2;236;166;75')
    expect(colorCode('#eca64b', 'truecolor', 'bg')).toBe('48;2;236;166;75')
    expect(colorCode('#eca64b', 'ansi256')).toBe(`38;5;${toAnsi256('#eca64b')}`)
    expect(colorCode('#eca64b', 'ansi256', 'bg')).toBe(
      `48;5;${toAnsi256('#eca64b')}`,
    )
    expect(colorCode('#ffd27a', 'ansi16')).toBe('93')
    expect(colorCode('#ffd27a', 'ansi16', 'bg')).toBe('103')
  })

  test('drops dark backgrounds at 16 colors', () => {
    expect(colorCode(TOKENS.surface, 'ansi16', 'bg')).toBeNull()
    expect(colorCode('#4a4846', 'ansi16', 'bg')).toBeNull()
  })
})

describe('a line at each depth', () => {
  const line = [
    seg('hot', TOKENS.hot, { bold: true }),
    seg(' row', TOKENS.text, { bg: TOKENS.surface }),
  ]

  test('truecolor', () => {
    const ansi = toAnsi(line, 'truecolor')
    expect(ansi).toContain('\x1b[1;38;2;')
    expect(ansi).toContain(';48;2;')
  })

  test('256 colors', () => {
    const ansi = toAnsi(line, 'ansi256')
    expect(ansi).toContain('38;5;')
    expect(ansi).toContain('48;5;')
    expect(ansi).not.toContain(';2;')
  })

  test('16 colors keep the text and drop the dark tint', () => {
    const ansi = toAnsi(line, 'ansi16')
    expect(ansi).not.toContain('38;')
    expect(ansi).not.toMatch(/\b4\d\b/)
    // oxlint-disable-next-line no-control-regex
    expect(ansi.replace(/\x1b\[[0-9;]*m/g, '')).toBe('hot row')
  })
})

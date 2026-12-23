/**
 * The ferry on the waiting screens (#2897): where it sits on the bar, its
 * stroke and its light, and the windows it stays out of.
 */
import {
  FERRY_ROWS,
  ferryRows,
  lineWidth,
  plain,
  toAnsi,
  waitingFrame,
  type Line,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'

const WIDTH = 40
const COLS = WIDTH + 6
const ferry = (value: number, ms = 0) => ferryRows(value, WIDTH, COLS, ms)
/** Each column's `fg` or `bg`. */
const columns = (line: Line, key: 'fg' | 'bg') =>
  line.flatMap((part) => [...part.text].map(() => part[key]))
const LANTERN = '#ffecb4'
const lantern = (lines: Line[]) => columns(lines[0], 'fg').indexOf(LANTERN)

describe('the ferry', () => {
  test('is two rows tall and rests on the bar', () => {
    const lines = ferry(0.5)
    expect(lines).toHaveLength(FERRY_ROWS)
    expect(lines.map(plain).map((row) => row.trim())).toEqual([
      '⣞⣳⡠⠊  ⡤⡄',
      '⢦⣼⣿⣿⣥⣤⣤⣤⡧⠁',
    ])
    for (const line of lines) expect(lineWidth(line)).toBe(COLS)
  })

  test('its lantern leads the bar from the first column to the last', () => {
    expect(lantern(ferry(0))).toBe(0)
    expect(lantern(ferry(0.5))).toBe(WIDTH / 2)
    expect(lantern(ferry(1))).toBe(WIDTH)
    // At the start only the lantern has come in
    expect(ferry(0).map(plain).join('').replaceAll(' ', '')).toHaveLength(2)
  })

  test('poles in a loop of a second, from the time alone', () => {
    const at = (ms: number) => JSON.stringify(ferry(0.5, ms))
    expect(new Set([0, 250, 500, 750].map(at)).size).toBe(3)
    expect(at(750)).toBe(at(250))
    expect(at(1000)).toBe(at(0))
    expect(at(249)).toBe(at(0))
  })

  test('the lantern lights the page around it, but not with 16 colors', () => {
    const [top] = ferry(0.5)
    const lit = columns(top, 'bg').flatMap((bg, i) => (bg ? [i] : []))
    expect(lit).toContain(lantern([top]))
    expect(Math.max(...lit) - Math.min(...lit)).toBeLessThan(9)
    expect(toAnsi(top, 'truecolor')).toContain('48;2;')
    expect(toAnsi(top, 'ansi256')).toContain('48;5;')
    const flat = toAnsi(top, 'ansi16')
    expect(flat).not.toMatch(/\[[0-9;]*(4\d|10\d)m/)
    expect(flat).toContain('[93m')
  })
})

describe('on the waiting screen', () => {
  const shell = {
    target: 'v2.1',
    app: 'apps/admin',
    path: 'agent' as const,
    stage: 'verify' as const,
    canUndo: false,
  }
  const model = {
    tasks: [
      { id: 'format', title: 'Format', status: 'done' as const },
      {
        id: 'verify',
        title: 'Type-check',
        status: 'running' as const,
        detail: 'codemod 40%',
      },
    ],
    times: { verify: { start: 0 } },
    log: [],
  }
  const screen = (cols: number, rows: number) =>
    waitingFrame(shell, model, { cols, rows, ms: 9000 })
  const sails = (lines: Line[]) =>
    lines.some((line) => line.some((part) => part.fg === LANTERN))

  test('rides right on top of the bar, under a blank row', () => {
    const lines = screen(120, 60)
    const text = lines.map(plain)
    const lamp = lines.findIndex((line) =>
      line.some((part) => part.fg === LANTERN),
    )
    expect(text[lamp - 2]).toContain('Checking the whole migration')
    expect(text[lamp - 1].trim()).toBe('')
    expect(text[lamp + FERRY_ROWS]).toMatch(/⣿{20,}.*%/)
    // The lantern is at the end of the bar
    const end = text[lamp + FERRY_ROWS].lastIndexOf('⣿')
    const at = columns(lines[lamp], 'fg').indexOf(LANTERN)
    expect(Math.abs(at - end)).toBeLessThanOrEqual(1)
  })

  test('only takes rows to spare: nothing is cut or left out', () => {
    for (let rows = 24; rows <= 80; rows++) {
      const lines = screen(120, rows)
      expect(lines.length).toBeLessThan(rows)
      const text = lines.map(plain).join('\n')
      expect(text).toContain('Checking the whole migration')
      expect(text).toContain('ctrl+c')
      if (rows >= 48) expect(sails(lines)).toBe(true)
    }
    // Room for the whole hero, but not for the ferry too
    expect(sails(screen(120, 42))).toBe(false)
  })
})

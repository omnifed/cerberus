/** The scene that ends a clean migration, and the hero while it is checked. */
import { describe, expect, test } from 'bun:test'
import {
  SCENE_TIMELINE as U,
  celebrates,
  celebrationFrame,
  fireLine,
  lineWidth,
  numeral,
  plain,
  progressOf,
  underworldFrame,
  waitingFrame,
  type DoneModel,
  type Line,
  type Shell,
  type TasksModel,
} from '@cerberus-design/codemod/tui'

type Task = TasksModel['tasks'][number]

const text = (lines: Line[]) => lines.map(plain).join('\n')
const SIZES = [
  [72, 23],
  [80, 24],
  [120, 40],
  [200, 60],
] as const
const TIMES = [0, 700, 2000, U.roar + 100, U.title + 200, 9000, 40_000]

const shell: Shell = {
  target: 'v2.1',
  app: 'apps/admin',
  path: 'agent',
  stage: 'verify',
  canUndo: false,
}
const done: DoneModel = {
  result: {
    clean: true,
    types: [],
    edits: 0,
    todos: 0,
    open: [],
    crashes: [],
    looks: [],
    build: 'pnpm run build',
  },
  groups: [{ title: 'Colors', text: 'x', places: ['a.tsx:1', 'b.tsx:2'] }],
  settled: 4,
  automatic: 23,
  agent: true,
}

describe('the underworld', () => {
  test('fills exactly its window, at any time', () => {
    for (const [cols, rows] of SIZES) {
      for (const ms of TIMES) {
        const lines = underworldFrame({ cols, rows, ms })
        expect(lines).toHaveLength(rows)
        for (const line of lines) expect(lineWidth(line)).toBe(cols)
      }
    }
  })

  test('is a pure function of time, and moves', () => {
    const at = (ms: number) =>
      JSON.stringify(underworldFrame({ cols: 80, rows: 24, ms }))
    expect(at(2000)).toBe(at(2000))
    expect(at(2000)).not.toBe(at(2100))
    // Once it settles, it redraws half as often
    expect(at(8300)).toBe(at(8320))
  })

  test('the title comes after the roar', () => {
    const at = (ms: number) =>
      text(underworldFrame({ cols: 100, rows: 30, ms }))
    expect(at(U.roar)).not.toContain('W E L C O M E')
    expect(at(U.title + 1500)).toContain(
      'W E L C O M E   T O   T H E   U N D E R W O R L D',
    )
  })

  test('the fire line is as tall as asked, and dark before it is lit', () => {
    const lit = fireLine(80, 3, 4000)
    expect(lit).toHaveLength(3)
    for (const line of lit) expect(lineWidth(line)).toBe(80)
    expect(text(lit).trim()).not.toBe('')
    expect(text(fireLine(80, 3, 4000, 0)).trim()).toBe('')
  })
})

test('numerals are three rows, and every digit is its own shape', () => {
  const shapes = Array.from({ length: 10 }, (_, i) =>
    text(numeral(i, () => '#ffffff')),
  )
  expect(new Set(shapes).size).toBe(10)
  expect(numeral(120, () => '#ffffff').map(lineWidth)).toEqual([14, 14, 14])
})

describe('the celebration', () => {
  test('shows the results and the keys under the scene, in every size', () => {
    for (const [cols, rows] of SIZES) {
      expect(celebrates({ cols, rows })).toBe(true)
      const lines = celebrationFrame(shell, done, { cols, rows, ms: 12_000 })
      expect(lines.length).toBeLessThan(rows)
      for (const line of lines)
        expect(lineWidth(line)).toBeLessThanOrEqual(cols)
      const shown = text(lines)
      expect(shown).toContain('Your app is on Cerberus v2.1')
      expect(shown).toContain('0 new type errors')
      expect(shown).toContain('0 TODOs left')
      expect(shown).toContain(
        'Not checked: your app’s build  ·  pnpm run build',
      )
      expect(shown).toContain('27 spots settled')
      expect(shown).toContain('l 2 to look at by eye')
    }
    expect(celebrates({ cols: 60, rows: 40 })).toBe(false)
    expect(celebrates({ cols: 120, rows: 20 })).toBe(false)
  })

  test('the keys are there from the first frame', () => {
    const first = celebrationFrame(shell, done, { cols: 120, rows: 40, ms: 0 })
    expect(text(first)).toContain('enter done')
  })
})

describe('the hero while it checks', () => {
  const task = (id: string, status: Task['status'], detail?: string): Task => ({
    id,
    title: id,
    status,
    detail,
  })
  const model = (last: Task) => ({
    tasks: [task('format', 'done'), task('codegen', 'skipped'), last],
    times: { verify: { start: 1000 } },
    log: [],
  })

  test('says it is busy, how far and for how long', () => {
    for (const [cols, rows] of SIZES) {
      const lines = waitingFrame(
        shell,
        model(task('verify', 'running', 'codemod 40%')),
        { cols, rows, ms: 65_000 },
      )
      expect(lines.length).toBeLessThan(rows)
      const shown = text(lines)
      expect(shown).toContain('Checking the whole migration')
      expect(shown).toMatch(/\d+%/)
      expect(shown).toContain('1m 05s')
      expect(shown).toContain('Nothing to do here')
      expect(shown).toContain('ctrl+c')
    }
  })

  test('the bar only moves forward', () => {
    const steps = [
      progressOf(model(task('verify', 'running')), 1000),
      progressOf(model(task('verify', 'running')), 20_000),
      progressOf(model(task('verify', 'running')), 900_000),
      progressOf(model(task('verify', 'running', 'codemod 0%')), 900_000),
      progressOf(model(task('verify', 'running', 'codemod 80%')), 900_000),
      progressOf(model(task('verify', 'done')), 900_000),
    ]
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
    expect(steps.at(-1)).toBe(1)
  })
})

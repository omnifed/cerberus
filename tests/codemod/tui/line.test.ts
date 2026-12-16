import {
  fit,
  lineWidth,
  plain,
  row,
  seg,
  space,
  toAnsi,
  truncateLine,
  truncateStart,
  withBackground,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'

const AMBER = '#eca64b'
const TEXT = '#f4f3f2'

describe('measuring and cutting', () => {
  test('counts visible columns, wide characters as two', () => {
    expect(lineWidth([seg('ab'), seg('⠶⠒', AMBER)])).toBe(4)
    expect(lineWidth([seg('名前')])).toBe(4)
    expect(plain([seg('a', AMBER), space(2), seg('b')])).toBe('a  b')
    expect(space(-3).text).toBe('')
  })

  test('cuts a line at the end, with an ellipsis', () => {
    const line = [seg('Menu.Trigger', AMBER), seg(' needs asChild', TEXT)]
    expect(truncateLine(line, 40)).toBe(line)
    const cut = truncateLine(line, 10)
    expect(plain(cut)).toBe('Menu.Trig…')
    expect(lineWidth(cut)).toBe(10)
    // The ellipsis takes the style of the segment it cut
    expect(cut.at(-1)?.fg).toBe(AMBER)
    expect(plain(truncateLine(line, 14))).toBe('Menu.Trigger …')
    expect(plain(truncateLine([seg('名前名前')], 4))).toBe('名…')
    expect(truncateLine(line, 0)).toEqual([])
  })

  test('cuts a path at the start', () => {
    expect(truncateStart('src/a.tsx', 20)).toBe('src/a.tsx')
    expect(truncateStart('components/forms/date-range.tsx', 16)).toBe(
      '…/date-range.tsx',
    )
    expect(truncateStart('ab名前', 3)).toBe('…前')
    expect(truncateStart('abc', 0)).toBe('')
  })
})

describe('layout', () => {
  test('fit pads or cuts to an exact width', () => {
    expect(plain(fit([seg('12')], 5))).toBe('12   ')
    expect(plain(fit([seg('12')], 5, 'right'))).toBe('   12')
    expect(plain(fit([seg('123456')], 4))).toBe('123…')
  })

  test('row gives fixed cells their width and shares the rest', () => {
    const line = row(20, [
      { content: '›', width: 2 },
      { content: [seg('name', TEXT)] },
      { content: seg('12', AMBER), width: 5, align: 'right' },
    ])
    expect(plain(line)).toBe(`› ${'name'.padEnd(13)}${'12'.padStart(5)}`)
    expect(lineWidth(line)).toBe(20)
    const shared = row(11, [{ content: 'a' }, { content: 'b' }])
    expect(plain(shared)).toBe('a    b     ')
    // No room left for the flexible cell
    expect(
      plain(row(3, [{ content: 'abc', width: 3 }, { content: 'x' }])),
    ).toBe('abc')
  })

  test('withBackground keeps a background a segment already has', () => {
    const line = withBackground(
      [seg('a'), seg('b', AMBER, { bg: '#000000' })],
      '#1b1a19',
    )
    expect(line.map((s) => s.bg)).toEqual(['#1b1a19', '#000000'])
  })
})

describe('toAnsi', () => {
  test('merges runs of one style and resets at the end', () => {
    const line = [seg('a', AMBER), seg('b', AMBER), seg('c'), seg('', TEXT)]
    expect(toAnsi(line, 'truecolor')).toBe('\x1b[38;2;236;166;75mab\x1b[0mc')
    expect(toAnsi([seg('x', TEXT, { bold: true })], 'truecolor')).toBe(
      '\x1b[1;38;2;244;243;242mx\x1b[0m',
    )
    expect(toAnsi([seg('plain')], 'truecolor')).toBe('plain')
  })

  test('writes the color for the depth', () => {
    const line = [seg('a', AMBER, { bg: '#1b1a19' })]
    expect(toAnsi(line, 'ansi256')).toBe('\x1b[38;5;215;48;5;234ma\x1b[0m')
    // At 16 colors a dark background tint is dropped
    expect(toAnsi(line, 'ansi16')).toBe('\x1b[33ma\x1b[0m')
    expect(toAnsi([seg('a', AMBER, { bg: AMBER })], 'ansi16')).toBe(
      '\x1b[33;43ma\x1b[0m',
    )
  })
})

/**
 * The building blocks of the screens, as lines: section rules, action
 * panels, key hints, the header and the dot progress bar. Ported from the
 * approved prototype (#2896), which drew them with Ink boxes.
 */
import { mix } from './color'
import { fit, lineWidth, seg, space, type Line, type Seg } from './line'
import { clamp, easeOut } from './math'

/** Acheron, dark mode (from @cerberus/tokens) */
export const t = {
  bg: '#0e0d0c',
  text: '#f4f3f2',
  sub: '#b4b3b2',
  muted: '#8f8d8b',
  faint: '#6a6764',
  rule: '#373431',
  surface: '#1b1a19',
  a10: '#fdf6ed',
  a20: '#fbeddb',
  a30: '#f7dcb7',
  a40: '#f4ca93',
  a50: '#f0b86f',
  a60: '#eca64b',
  a70: '#bd853c',
  a80: '#8e642d',
  a90: '#5e431e',
  hot: '#fffaf2',
}

/** One color per transform, for the breakdown bar and its legend. */
export const SHADES = [t.a50, t.a30, t.a70, t.a90]

export const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'
export const spinner = (ms: number) => SPIN[Math.floor(ms / 80) % SPIN.length]

/** The page: a margin on both sides, panels hang 3 columns into it. */
export interface Page {
  /** Terminal columns. */
  cols: number
  /** The left and right margin. */
  pad: number
  /** Content width. */
  w: number
}

export function pageOf(cols: number): Page {
  const pad = cols >= 70 ? 5 : 3
  return { cols, pad, w: Math.max(10, cols - pad * 2) }
}

/** A content line placed in the page. */
export const indent = (page: Page, line: Line): Line => [
  space(page.pad),
  ...fit(line, page.w),
]

export const blank = (count = 1): Line[] =>
  Array.from({ length: count }, () => [])

/** `lines` once `ms` reaches `at`; until then blank lines hold their place. */
export const reveal = (ms: number, at: number, lines: Line[]): Line[] =>
  ms >= at ? lines : blank(lines.length)

/** Text from user files, on one line and without control characters. */
export const clean = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/\p{Cc}/gu, '')
    .trim()

/** The paths a run reads, as typed but always relative-looking: `./src`. */
export const shownPaths = (paths: string[]) =>
  paths
    .map((p) =>
      p === '.'
        ? './'
        : /^(\.{1,2}[\\/]|[\\/]|[a-zA-Z]:)/.test(p)
          ? p
          : `./${p}`,
    )
    .join(' ')

export const plural = (count: number, word: string, many = `${word}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? word : many}`

/** A section you read: its label, then a dotted rule that draws in. */
export function dotRule(page: Page, label?: string, k = 1): Line {
  const head = label ? `${label.toUpperCase()}   ` : ''
  const n = page.w - head.length
  const drawn = Math.floor(n * easeOut(k))
  const dots: Seg[] = Array.from({ length: n }, (_, i) => {
    const f = i / n
    return seg(
      i < drawn && f < 0.92 ? '⠒' : ' ',
      mix(t.a80, t.surface, f * 1.15),
    )
  })
  return indent(page, [
    ...(head ? [seg(head, mix(t.bg, t.a60, k * 3))] : []),
    ...dots,
  ])
}

export interface PanelRow {
  line: Line
  /** A highlight behind the row and one column either side of it. */
  bg?: string
}

export interface PanelOptions {
  /** No empty rows above and below the content. */
  tight?: boolean
  title: string
  /** The primary action: a brighter border. */
  cta?: boolean
  /** Text at the right of the top edge. */
  aside?: string
  rows: Array<Line | PanelRow>
  /** Animate in from `at`: the top edge draws left to right, the frame fades up. */
  ms?: number
  at?: number
  /** 0–1: brightens the border and the title. */
  flash?: number
}

/**
 * A section you act on. The border hangs 3 columns into the page margin, so
 * the title lines up with section labels and the rows with their content.
 */
export function panel(page: Page, options: PanelOptions): Line[] {
  const {
    title,
    cta,
    aside,
    rows,
    ms = 1e9,
    at = 0,
    flash = 0,
    tight,
  } = options
  const k = clamp((ms - at) / 420)
  const edge = mix(cta ? t.a70 : t.a90, t.a40, flash)
  const top = mix(t.bg, edge, easeOut(k * 1.4))
  const frame = mix(t.bg, edge, k * k)
  const titleColor = mix(
    t.bg,
    mix(cta ? t.a50 : t.a70, t.a20, flash),
    easeOut(k * 2),
  )
  const width = page.w + 6
  const label = ` ${title.toUpperCase()} `
  const asideText = aside ? ` ${aside} ` : ''
  const fill = Math.max(0, width - 4 - label.length - asideText.length)
  const parts: Seg[] = [
    seg('╭─', top),
    seg(label, titleColor, { bold: cta }),
    seg('─'.repeat(fill), top),
    seg(asideText, mix(t.bg, t.muted, k)),
    seg('─╮', top),
  ]
  // The top edge draws in from the left
  let budget = Math.floor(width * easeOut(k))
  const edgeLine = parts.map((part) => {
    const shown = part.text.slice(0, Math.max(0, budget))
    budget -= part.text.length
    return { ...part, text: shown.padEnd(part.text.length) }
  })

  const margin = space(page.pad - 3)
  const side = seg('│', frame)
  const inset: Line[] = tight ? [] : [[]]
  const body = [...inset, ...rows, ...inset].map((item): Line => {
    const { line, bg } = Array.isArray(item) ? { line: item } : item
    const inner = fit(line, page.w)
    const highlight = (text: string) => seg(text, undefined, bg ? { bg } : {})
    return [
      margin,
      side,
      space(1),
      highlight(' '),
      ...(bg ? inner.map((s) => ({ ...s, bg: s.bg ?? bg })) : inner),
      highlight(' '),
      space(1),
      side,
    ]
  })
  return [
    [margin, ...edgeLine],
    ...body,
    [margin, seg(`╰${'─'.repeat(width - 2)}╯`, frame)],
  ]
}

export interface KeyHint {
  key: string
  label: string
  primary?: boolean
}

/** Key hints: `enter run 478 changes    ↑↓ move    q quit`. */
export function keys(items: KeyHint[]): Line {
  return items.flatMap((item, i) => [
    ...(i ? [space(4)] : []),
    seg(item.key, item.primary ? t.a30 : t.sub, { bold: item.primary }),
    seg(` ${item.label}`, item.primary ? t.a60 : t.faint),
  ])
}

export interface HeaderInfo {
  /** The version migrated to: `v2.1`. */
  to: string
  /** What is being migrated: `./src`. */
  right?: string
}

/** `⣿⣿ cerberus  codemod` … `v1.9 → v2.1 · ./src` */
export function header(page: Page, info: HeaderInfo): Line {
  const left: Line = [
    seg('⣿⣿ ', t.a60),
    seg('cerberus', t.text, { bold: true }),
    seg('  codemod', t.muted),
  ]
  const right: Line = [
    seg('v1.9', t.a70),
    seg('  →  ', t.faint),
    seg(info.to, t.a40),
    ...(info.right ? [seg(`   ·   ${info.right}`, t.muted)] : []),
  ]
  const gap = Math.max(1, page.w - lineWidth(left) - lineWidth(right))
  return indent(page, [...left, space(gap), ...right])
}

/** A progress bar of dots. A light sweeps along the lit part while it runs. */
export function dotBar(
  value: number,
  width: number,
  live: boolean,
  ms: number,
): Line {
  const exact = clamp(value) * width
  const filled = Math.floor(exact)
  return Array.from({ length: width }, (_, i): Seg => {
    if (i < filled) {
      const wave = live
        ? Math.max(0, 1 - Math.abs(i - ((ms / 40) % (filled + 8)) + 4) / 4)
        : 0
      const base = mix(t.a80, t.a40, filled <= 1 ? 1 : i / (filled - 1))
      return seg('⠶', mix(base, t.a20, wave * 0.8))
    }
    if (i === filled && live && value < 1) {
      return seg(exact - filled > 0.5 ? '⠶' : '⠆', t.a20)
    }
    return seg('⠒', t.rule)
  })
}

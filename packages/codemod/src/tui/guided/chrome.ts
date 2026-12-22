/** The parts the guided screens share: the stepper, code and the footer. */
import type { CodeLine } from '../../guided/snippet'
import { mix } from '../color'
import {
  fit,
  lineWidth,
  row,
  seg,
  space,
  truncateLine,
  type Line,
  type Seg,
} from '../line'
import { clamp, easeOut } from '../math'
import type { Frame } from '../model'
import {
  blank,
  clean,
  header,
  indent,
  keys,
  t,
  type KeyHint,
  type Page,
} from '../widgets'
import { STAGES, type Shell } from './model'

/** How long a notice stays. */
export const NOTICE_MS = 4000

/** Text broken at spaces to `width` columns. */
export function wrap(text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of clean(text).split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (lineWidth([seg(next)]) > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  return line ? [...lines, line] : lines
}

/** Every color of a line, `k` of the way in from the background. */
export const fadeIn = (line: Line, k: number, from = t.bg): Line =>
  k >= 1
    ? line
    : line.map((s) => ({
        ...s,
        fg: s.fg && mix(from, s.fg, easeOut(k)),
        bg: s.bg && mix(from, s.bg, easeOut(k)),
      }))

/** `✓ Upgrade ⠒⠒⠒ ◆ Fix ⠒⠒⠒ ◇ Choose`: where the migration is. */
export function stepper(page: Page, shell: Shell, ms: number): Line {
  const stages = STAGES[shell.path]
  const current = stages.findIndex(([stage]) => stage === shell.stage)
  const labels = stages.reduce((sum, [, label]) => sum + label.length + 2, 0)
  const gaps = stages.length - 1
  const width = Math.min(page.w, 112)
  const link = Math.floor((width - labels) / gaps) - 2
  if (link < 2) {
    // No room for all of them: the current one, and how far along it is
    return indent(page, [
      seg('◆ ', t.a50),
      seg(stages[current][1], t.a20, { bold: true }),
      seg(`   step ${current + 1} of ${stages.length}`, t.muted),
    ])
  }
  return indent(
    page,
    stages.flatMap(([, label], i): Line => {
      const state = i < current ? 'done' : i === current ? 'now' : 'next'
      const breath = (Math.sin(ms / 420) + 1) / 2
      const mark =
        state === 'done'
          ? seg('✓ ', t.a60)
          : state === 'now'
            ? seg('◆ ', mix(t.a60, t.a20, breath))
            : seg('◇ ', t.faint)
      const text = seg(
        label,
        state === 'done' ? t.muted : state === 'now' ? t.a20 : t.faint,
        { bold: state === 'now' },
      )
      if (i === gaps) return [mark, text]
      // The link into the current step lights up as it opens
      const lit =
        i < current - 1 ? 1 : i === current - 1 ? easeOut(ms / 600) : 0
      const dots: Seg[] = Array.from({ length: link }, (_, x) =>
        seg('⠒', x / link < lit ? mix(t.a90, t.a60, x / link) : t.rule),
      )
      return [mark, text, space(1), ...dots, space(1)]
    }),
  )
}

/** The lines above every guided screen's content. */
export const top = (
  page: Page,
  shell: Shell,
  ms: number,
  air = false,
): Line[] => [
  [],
  header(page, { to: shell.target, right: shell.app }),
  ...blank(air ? 2 : 1),
  stepper(page, shell, ms),
  ...blank(air ? 2 : 1),
]

/** The keys, with what the last one did above them. */
export function bottom(
  page: Page,
  shell: Shell,
  hints: KeyHint[],
  ms: number,
): Line[] {
  const { notice } = shell
  const age = notice ? ms - notice.at : Infinity
  const shown =
    notice && age < NOTICE_MS
      ? [
          seg(
            notice.tone === 'done'
              ? '✓  '
              : notice.tone === 'warn'
                ? '!  '
                : '',
            t.a50,
          ),
          seg(clean(notice.text), mix(t.hot, t.a40, clamp(age / 500))),
        ]
      : []
  return [indent(page, shown), [], ...keyRows(page, hints)]
}

/** The keys, on as many rows as they need: none is cut off. */
export function keyRows(page: Page, hints: KeyHint[]): Line[] {
  const rows: KeyHint[][] = [[]]
  for (const hint of hints) {
    const last = rows.at(-1) as KeyHint[]
    if (last.length && lineWidth(keys([...last, hint])) > page.w) {
      rows.push([hint])
    } else last.push(hint)
  }
  return rows.map((items) => indent(page, keys(items)))
}

/** Code with line numbers; removed lines dim, added ones lit. */
export function codeRows(
  code: CodeLine[],
  width: number,
  ms: number,
  max = Infinity,
): Array<{ line: Line; bg?: string }> {
  const digits = Math.max(
    3,
    ...code.map((line) => String(line.number ?? '').length),
  )
  const shown = code.length > max ? code.slice(0, Math.max(1, max - 1)) : code
  const rows = shown.map((line, i) => {
    const mark =
      line.kind === 'add'
        ? '+'
        : line.kind === 'remove'
          ? '-'
          : line.kind === 'target'
            ? '›'
            : ' '
    const color =
      line.kind === 'add'
        ? t.a20
        : line.kind === 'remove'
          ? t.faint
          : line.kind === 'target'
            ? t.text
            : t.muted
    // Added lines land hot, one after the other
    const heat = line.kind === 'add' ? clamp(1 - (ms - 120 - i * 30) / 500) : 0
    return {
      line: truncateLine(
        [
          seg(`${mark} `, line.kind === 'remove' ? t.a80 : t.a50),
          seg(`${String(line.number ?? '⋯').padStart(digits)}   `, t.faint),
          seg(line.text.replace(/\p{Cc}/gu, ''), mix(color, t.hot, heat)),
        ],
        width,
      ),
      bg: line.kind === 'add' || line.kind === 'target' ? t.surface : undefined,
    }
  })
  return code.length > shown.length
    ? [
        ...rows,
        {
          line: [
            space(digits + 5),
            seg(`and ${code.length - shown.length} more lines`, t.faint),
          ],
        },
      ]
    : rows
}

/** Two blocks of lines next to each other. */
export function beside(
  left: Line[],
  right: Line[],
  widths: [number, number],
  gap: number,
): Line[] {
  return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => [
    ...fit(left[i] ?? [], widths[0]),
    space(gap),
    ...fit(right[i] ?? [], widths[1]),
  ])
}

/** `air`: there is room for more space between the parts. */
export type Build = (squeeze: number, air: boolean) => Line[]

/** The roomiest of `levels` layouts that fits the window. */
export function roomiest(build: Build, frame: Frame, levels: number): Line[] {
  let lines = build(0, true)
  if (lines.length < frame.rows) return lines
  for (let squeeze = 0; squeeze < levels; squeeze++) {
    lines = build(squeeze, false)
    if (lines.length < frame.rows) return lines
  }
  return lines
}

export { row }

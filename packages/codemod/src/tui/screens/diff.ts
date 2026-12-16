/**
 * A diff viewer: the unified diff of what a run changes (or would change),
 * scrolled with the arrow keys. Long diffs never make the frame taller than
 * the window.
 */
import { row, seg, type Line } from '../line'
import type { DiffModel, Frame } from '../model'
import { header, indent, keys, pageOf, t } from '../widgets'

/** Rows the viewer keeps for its header, rule and keys. */
const CHROME_ROWS = 6

/** How many diff lines fit in a window `rows` tall. */
export const diffPageSize = (rows: number) => Math.max(3, rows - CHROME_ROWS)

/** The first line to show, kept in range. */
export const clampScroll = (scroll: number, lines: number, rows: number) =>
  Math.max(0, Math.min(scroll, lines - diffPageSize(rows)))

/** A diff line as text: tabs as spaces, no control characters. */
const display = (line: string) =>
  line.replaceAll('\t', '  ').replace(/\p{Cc}/gu, '') || ' '

function color(line: string): string {
  if (line.startsWith('+++') || line.startsWith('---')) return t.text
  if (line.startsWith('@@')) return t.a70
  if (line.startsWith('+')) return t.a30
  if (line.startsWith('-')) return t.faint
  return t.muted
}

export function diffFrame(model: DiffModel, frame: Frame): Line[] {
  const page = pageOf(frame.cols)
  const size = diffPageSize(frame.rows)
  const scroll = clampScroll(model.scroll, model.lines.length, frame.rows)
  const shown = model.lines.slice(scroll, scroll + size)
  const last = Math.min(model.lines.length, scroll + size)
  return [
    [],
    header(page, { to: model.target, right: model.title }),
    [],
    indent(
      page,
      row(page.w, [
        { content: seg('DIFF', t.a60) },
        {
          content: seg(
            `${scroll + 1}–${last} of ${model.lines.length.toLocaleString('en-US')}`,
            t.muted,
          ),
          width: 32,
          align: 'right',
        },
      ]),
    ),
    ...shown.map((line) => indent(page, [seg(display(line), color(line))])),
    [],
    indent(
      page,
      keys([
        { key: '↑↓', label: 'scroll' },
        { key: 'space', label: 'page' },
        { key: 'esc', label: 'back', primary: true },
      ]),
    ),
  ]
}

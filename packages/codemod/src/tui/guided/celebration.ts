/**
 * The end of a clean migration: the gate of the underworld, with the
 * results under it. Only an app with nothing open gets here.
 */
import { U, underworldFrame } from '../art/underworld'
import { mix } from '../color'
import { lineWidth, seg, space, type Line } from '../line'
import { clamp } from '../math'
import type { Frame } from '../model'
import { clean, keys, plural, t, type KeyHint } from '../widgets'
import { NOTICE_MS, fadeIn } from './chrome'
import type { DoneModel, Shell } from './model'
import { NOT_BUILT, doneTitle } from './screens'
import { centered } from './waiting'

/** The rows under the scene: a gap, the results, the keys. */
const RESULT_ROWS = 7

export function celebrationFrame(
  shell: Shell,
  model: DoneModel,
  frame: Frame,
): Line[] {
  const { cols, rows, ms } = frame
  const { result, groups } = model
  const looks = groups.reduce((sum, group) => sum + group.places.length, 0)
  const settled = model.automatic + model.settled
  const show = (line: Line, at: number) =>
    ms < at ? [] : fadeIn(centered(line, cols), clamp((ms - at) / 500))
  const scores = [
    `${plural(result.types?.length ?? 0, 'new type error')}`,
    `${plural(result.todos, 'TODO')} left`,
    ...(settled ? [`${plural(settled, 'spot')} settled`] : []),
  ]
  const score = scores.flatMap((text, i): Line => [
    ...(i ? [space(cols < 90 ? 3 : 6)] : []),
    // Each lands hot, like points on a board
    seg('✓ ', mix(t.hot, t.a60, clamp((ms - U.results - 300 - i * 220) / 600))),
    seg(text, t.sub),
  ])
  const hints: KeyHint[] = [
    { key: 'enter', label: 'done', primary: true },
    ...(looks ? [{ key: 'l', label: `${looks} to look at by eye` }] : []),
    { key: 'g', label: 'guide' },
    ...(shell.canUndo ? [{ key: 'u', label: 'undo' }] : []),
  ]
  const { notice } = shell
  const said = notice && ms - notice.at < NOTICE_MS ? notice.text : ''
  const footer = keys(hints)
  return [
    ...underworldFrame({ cols, rows: rows - 1 - RESULT_ROWS, ms }),
    [],
    show(
      [seg(doneTitle(model, shell.target), t.a10, { bold: true })],
      U.results,
    ),
    show(score, U.results + 300),
    show(
      [seg(`${NOT_BUILT}${result.build ? `  ·  ${result.build}` : ''}`, t.a40)],
      U.results + 900,
    ),
    said ? centered([seg(clean(said), t.a40)], cols) : [],
    lineWidth(footer) > cols - 2
      ? centered(keys(hints.slice(0, 2)), cols)
      : centered(footer, cols),
    [],
  ]
}

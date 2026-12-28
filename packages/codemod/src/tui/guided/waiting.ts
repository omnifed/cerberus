/**
 * The codemod is working and there is nothing to do: the opening's hero comes
 * back over one large progress section, so it's clear what blocks the next
 * step. A ferry rides the bar where there are rows to spare. The final checks,
 * the type-check and the search for crashes between stages use it.
 */
import type { Task } from '../../guided/tasks'
import { ferryRows } from '../art/ferry'
import { splashFrame } from '../art/splash'
import { mix } from '../color'
import { lineWidth, seg, space, truncateLine, type Line } from '../line'
import { clamp } from '../math'
import type { Frame } from '../model'
import { clean, keys, pageOf, spinner, t } from '../widgets'
import { fadeIn, roomiest, top } from './chrome'
import type { Shell, TasksModel } from './model'

/** A line in the middle of the window. */
export const centered = (line: Line, cols: number): Line => {
  const cut = truncateLine(line, cols - 2)
  return [space(Math.floor((cols - lineWidth(cut)) / 2)), ...cut]
}

/** What each task is called here, and its share of the wait. */
const PARTS: Record<string, [label: string, share: number]> = {
  format: ['Format', 1],
  codegen: ['Codegen', 1.5],
  verify: ['Types and codemod', 8],
  types: ['Types', 8],
  crashes: ['Crashes', 3],
}

const ended = (task: Task) => !['waiting', 'running'].includes(task.status)

/** How far a running task is: its own percentage, or a guess that slows. */
function within(task: Task, seconds: number): number {
  const known = /(\d{1,3})%/.exec(task.detail ?? '')
  // The type-check comes before the codemod, and can't say how far it is
  const guess = 0.35 * (1 - Math.exp(-seconds / 14))
  return known ? 0.35 + 0.65 * (Number(known[1]) / 100) : guess
}

export function progressOf(model: TasksModel, ms: number): number {
  const share = (task: Task) => PARTS[task.id]?.[1] ?? 1
  const total = model.tasks.reduce((sum, task) => sum + share(task), 0)
  const done = model.tasks.reduce((sum, task) => {
    if (ended(task)) return sum + share(task)
    const start = model.times[task.id]?.start
    return task.status === 'running' && start !== undefined
      ? sum + share(task) * within(task, (ms - start) / 1000)
      : sum
  }, 0)
  return total ? done / total : 0
}

/** `48s`, `1m 05s` */
export const elapsed = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
}

/** The columns of the percentage, right of the bar. */
const PERCENT_WIDTH = 6

/** The progress bar, two rows thick, with a burning head. */
function bigBar(value: number, width: number, live: boolean, ms: number) {
  const head = clamp(value) * width
  return [0, 1].map((row): Line =>
    Array.from({ length: width }, (_, i) => {
      if (i >= head) return seg(row ? '⠉' : '⣀', t.rule)
      const behind = head - i
      const wave = live
        ? Math.max(0, 1 - Math.abs(i - ((ms / 32) % (head + 16)) + 8) / 8)
        : 0
      const burn = live
        ? clamp(1 - behind / 5) * (0.75 + 0.25 * Math.sin(ms / 60 + i))
        : 0
      const base = mix(row ? t.a90 : t.a80, row ? t.a60 : t.a50, i / width)
      return seg('⣿', mix(mix(base, t.a30, wave * 0.7), t.hot, burn))
    }),
  )
}

export function waitingFrame(
  shell: Shell,
  model: TasksModel,
  frame: Frame,
): Line[] {
  const { cols, ms } = frame
  const page = pageOf(cols)
  const value = progressOf(model, ms)
  const finished = model.tasks.every(ended)
  const now = model.tasks.find((task) => task.status === 'running')
  const final = shell.stage === 'verify'
  const percent = String(Math.floor(value * 100))
  const breath = (Math.sin(ms / 420) + 1) / 2
  const headline: Line = finished
    ? [seg('Done', t.a20, { bold: true })]
    : [
        seg(`${spinner(ms)}  `, t.a40),
        seg(
          final
            ? 'Checking the whole migration'
            : now?.id === 'crashes'
              ? 'Looking for parts that will crash'
              : 'Type-checking against v2',
          mix(t.a40, t.a10, breath),
          { bold: true },
        ),
      ]
  const barWidth = Math.min(72, page.w - 8)
  const steps = model.tasks.flatMap((task, i): Line => {
    const label = PARTS[task.id]?.[0] ?? task.title
    const running = task.status === 'running'
    return [
      ...(i ? [space(5)] : []),
      ended(task)
        ? seg(task.status === 'failed' ? '! ' : '✓ ', t.a60)
        : seg(running ? '◆ ' : '◇ ', running ? t.a30 : t.faint),
      seg(label, running ? t.a20 : ended(task) ? t.muted : t.faint, {
        bold: running,
      }),
    ]
  })
  const doing = now
    ? [now.title, now.detail].filter(Boolean).map((s) => clean(s as string))
    : []
  const ferry = ferryRows(value, barWidth, barWidth + PERCENT_WIDTH, ms).map(
    (line) => centered(line, cols),
  )
  const section = (tight: boolean, sails: boolean): Line[] => {
    const gap = tight ? [] : [[] as Line]
    return [
      ...gap,
      centered(headline, cols),
      [],
      ...(sails ? ferry : []),
      ...bigBar(value, barWidth, !finished, ms).map((line, row) =>
        centered(
          [
            ...line,
            seg((row ? '' : `${percent}%`).padStart(PERCENT_WIDTH), t.a20, {
              bold: true,
            }),
          ],
          cols,
        ),
      ),
      [],
      ...(model.tasks.length > 1 ? [centered(steps, cols), ...gap] : []),
      centered(
        [
          seg(doing.join('  ·  '), t.sub),
          seg(
            ms >= 3000 ? `${doing.length ? '  ·  ' : ''}${elapsed(ms)}` : '',
            t.muted,
          ),
        ],
        cols,
      ),
      centered(
        [seg('Nothing to do here. The next screen opens by itself.', t.muted)],
        cols,
      ),
      ...gap,
      centered(
        keys([
          {
            key: 'ctrl+c',
            label: model.stopping
              ? 'stopping after this step…'
              : 'stop: you can come back',
          },
        ]),
        cols,
      ),
    ].map((line) => fadeIn(line, clamp((ms - 150) / 400)))
  }
  const layouts: Array<
    [hero: 'full' | 'compact', stepper: boolean, tight: boolean]
  > = [
    ['full', true, false],
    ['full', false, false],
    ['full', false, true],
    ['compact', true, false],
    ['compact', false, false],
    ['compact', false, true],
  ]
  const heroes = new Map<string, Line[]>()
  const heroOf = (hero: 'full' | 'compact') => {
    const drawn =
      heroes.get(hero) ??
      splashFrame({ width: cols, ms, logo: hero === 'full' })
    heroes.set(hero, drawn)
    return drawn
  }
  const layout = (level: number, air: boolean, sails: boolean) => {
    const [hero, stepper, tight] = layouts[level]
    return [
      ...(stepper ? top(page, shell, ms, air) : []),
      ...heroOf(hero),
      ...section(tight, sails),
    ]
  }
  let level = 0
  const still = roomiest(
    (squeeze, air) => {
      level = squeeze
      return layout(squeeze, air, false)
    },
    frame,
    layouts.length,
  )
  // The ferry comes before extra space, but never costs the hero or the steps
  const sailing = [true, false]
    .map((air) => layout(level, air, true))
    .find((lines) => lines.length < frame.rows)
  return sailing ?? still
}

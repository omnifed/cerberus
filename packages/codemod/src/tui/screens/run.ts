/**
 * The run: a progress bar per transform, file and edit counters, and a Live
 * panel streaming the rewrites. Real runs can be faster than the eye, so a
 * bar never fills faster than its `minMs`, and an edit shows once its bar
 * reaches the file it was in. The app holds the next transform until the bar
 * is full, so the screen never runs ahead of the work.
 */
import { mix } from '../color'
import { row, seg, space, truncateStart, type Line } from '../line'
import { clamp } from '../math'
import type { Frame, RunBar, RunFeedItem, RunModel } from '../model'
import {
  blank,
  clean,
  dotBar,
  dotRule,
  header,
  indent,
  keys,
  pageOf,
  panel,
  plural,
  shownPaths,
  spinner,
  t,
} from '../widgets'

/** The least time a transform's bar takes to fill, for `total` files. */
export const barMinMs = (total: number) =>
  Math.round(clamp(250 + total * 12, 250, 1600))

/** The summary takes over this long after the last bar is full. */
export const HANDOFF_MS = 700

/** How full a bar is on screen at `ms` (0–1). */
export function barValue(bar: RunBar, ms: number): number {
  if (bar.start === undefined || ms < bar.start) return 0
  let done = 0
  for (const [at, count] of bar.samples) if (at <= ms) done = count
  const real = bar.total ? done / bar.total : 1
  return Math.min(real, (ms - bar.start) / bar.minMs)
}

/** When a bar is full on screen, once its work is done. */
export function barEnd(bar: RunBar): number | undefined {
  if (bar.start === undefined) return undefined
  const last = bar.samples.at(-1)
  if (bar.total && (!last || last[1] < bar.total)) return undefined
  return Math.max(last?.[0] ?? bar.start, bar.start + bar.minMs)
}

/** When an edit shows in the feed: once its bar has reached its file. */
export function feedAt(model: RunModel, item: RunFeedItem): number {
  const bar = model.bars[item.bar]
  return Math.max(item.at, (bar.start ?? item.at) + item.progress * bar.minMs)
}

/** When the last bar is full on screen, once the run is done. */
export function runEnd(model: RunModel): number | undefined {
  let end = 0
  for (const bar of model.bars) {
    const at = barEnd(bar)
    if (at === undefined) return undefined
    end = Math.max(end, at)
  }
  return end
}

const FEED_ROWS = 6

function liveRows(model: RunModel, ms: number, width: number): Line[] {
  const shown = model.feed
    .map((item) => ({ item, at: feedAt(model, item) }))
    .filter(({ at }) => at <= ms)
    .slice(-FEED_ROWS)
  const wide = width >= 100
  const fileWidth = wide ? 34 : Math.floor(width * 0.32)
  const fromWidth = wide ? 36 : Math.floor(width * 0.3)
  return Array.from({ length: FEED_ROWS }, (_, i) => {
    const entry = shown[i - (FEED_ROWS - shown.length)]
    if (!entry) return []
    const age = FEED_ROWS - 1 - i // 0 is the newest
    const fade = 1 - age * 0.15
    // The newest line lands hot, then cools
    const fresh = clamp(1 - (ms - entry.at) / 300)
    const { edit } = entry.item
    return row(width, [
      {
        content: seg(
          age === 0 ? '›' : '·',
          mix(t.bg, age === 0 ? t.a60 : t.a90, fade),
        ),
        width: 4,
      },
      {
        content: seg(
          truncateStart(clean(edit.file), fileWidth - 2),
          mix(t.bg, t.muted, fade),
        ),
        width: fileWidth,
      },
      {
        content: seg(clean(edit.from), mix(t.bg, t.faint, fade)),
        width: fromWidth,
      },
      { content: seg('→', mix(t.bg, t.a90, fade)), width: 4 },
      {
        // A rewrite that removes code has nothing to show on the right
        content: edit.to.trim()
          ? seg(clean(edit.to), mix(mix(t.bg, t.a40, fade), t.hot, fresh))
          : seg('removed', mix(t.bg, t.faint, fade)),
      },
    ])
  })
}

export function runFrame(model: RunModel, frame: Frame): Line[] {
  const { ms } = frame
  const page = pageOf(frame.cols)
  const spin = spinner(ms)
  const nameWidth =
    Math.max(...model.bars.map((b) => b.transform.name.length)) + 4
  const barWidth = Math.max(10, page.w - (4 + nameWidth + 6 + 4 + 16))

  const visible = model.feed.filter((item) => feedAt(model, item) <= ms)
  const bars = model.bars.flatMap((bar, i): Line[] => {
    const value = barValue(bar, ms)
    const end = barEnd(bar)
    const state =
      end !== undefined && ms >= end
        ? 'done'
        : value > 0 || (bar.start !== undefined && ms >= bar.start)
          ? 'run'
          : 'wait'
    // The check flashes as it lands
    const pop = state === 'done' ? clamp(1 - (ms - (end as number)) / 500) : 0
    const edits = model.feed.filter((item) => item.bar === i).length
    const [group, name] = bar.transform.name.split('/')
    const line = row(page.w, [
      {
        content: seg(
          state === 'done' ? '✓' : state === 'run' ? spin : '·',
          state === 'wait' ? t.rule : mix(t.a60, t.hot, pop),
        ),
        width: 4,
      },
      {
        content: [
          seg(`${group}/`, t.faint),
          seg(
            name,
            state === 'wait' ? t.faint : state === 'run' ? t.a20 : t.text,
          ),
        ],
        width: nameWidth,
      },
      {
        content: dotBar(
          state === 'done' ? 1 : value,
          barWidth,
          state === 'run',
          ms,
        ),
        width: barWidth,
      },
      {
        content: seg(
          `${Math.round((state === 'done' ? 1 : value) * 100)}%`,
          state === 'wait' ? t.faint : state === 'run' ? t.a30 : t.sub,
        ),
        width: 6,
        align: 'right',
      },
      { content: '', width: 4 },
      {
        content: seg(
          state === 'done'
            ? plural(edits, 'change')
            : state === 'run'
              ? 'running'
              : 'queued',
          state === 'done' ? t.muted : t.faint,
        ),
      },
    ])
    return [indent(page, line), ...(i < model.bars.length - 1 ? blank() : [])]
  })

  // Overall progress, weighted by the files each transform reads
  const steps = model.bars.reduce((sum, b) => sum + b.total, 0)
  const progress = steps
    ? model.bars.reduce((sum, b) => sum + barValue(b, ms) * b.total, 0) / steps
    : 1
  const end = runEnd(model)
  const elapsed = (Math.min(ms, end ?? ms) / 1000).toFixed(1)
  const dot = seg('   ·   ', t.rule)
  const counters = indent(page, [
    space(4),
    seg(Math.round(progress * model.files).toLocaleString('en-US'), t.text),
    seg(` of ${plural(model.files, 'file')}`, t.muted),
    dot,
    seg(visible.length.toLocaleString('en-US'), t.text),
    seg(
      model.predictedEdits === undefined
        ? ` ${visible.length === 1 ? 'edit' : 'edits'}`
        : ` of ${plural(model.predictedEdits, 'edit')}`,
      t.muted,
    ),
    dot,
    seg(`${elapsed}s`, t.muted),
  ])

  const footer = model.stopped
    ? [seg('Stopped. Nothing was written.', t.a40, { bold: true })]
    : model.stopping
      ? [seg('Stopping after this file…', t.a40)]
      : keys([
          {
            key: 'ctrl+c',
            label: model.dryRun
              ? 'stop: a dry run writes nothing'
              : 'stop safely: nothing is written until the run ends',
          },
        ])

  return [
    [],
    header(page, { to: model.versions.target, right: shownPaths(model.paths) }),
    ...blank(2),
    dotRule(page, model.dryRun ? 'Previewing' : 'Migrating'),
    [],
    ...bars,
    ...blank(2),
    counters,
    ...blank(2),
    ...panel(page, {
      title: 'Live',
      aside: 'newest last',
      rows: liveRows(model, ms, page.w),
    }),
    [],
    indent(page, footer),
  ]
}

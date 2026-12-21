/**
 * The summary: what changed per transform, the spots that need a decision,
 * and the next steps, which are the primary call to action. It reads the run
 * result and `nextSteps()`, the same data as the plain summary and the report.
 */
import { guideSection } from '../../guide'
import { nextSteps, rewrittenPaths } from '../../next-steps'
import type { RunResult } from '../../run'
import type { Flag } from '../../types'
import { mix } from '../color'
import { row, seg, space, type Line } from '../line'
import { clamp, easeOut } from '../math'
import type { Frame, SummaryModel } from '../model'
import {
  SHADES,
  blank,
  clean,
  header,
  indent,
  keys,
  pageOf,
  panel,
  plural,
  reveal,
  shownPaths,
  t,
  type KeyHint,
  type Page,
} from '../widgets'

const D_AT = 1000
const N_AT = 1700
/** How long a key's notice (`Copied 3 commands`) stays. */
export const NOTICE_MS = 2500

export interface DecisionGroup {
  message: string
  count: number
  /** `§5` */
  section: string
}

/** Flags with the same message, most frequent first. */
export function decisionGroups(flags: Flag[]): DecisionGroup[] {
  const groups = new Map<string, DecisionGroup>()
  for (const flag of flags) {
    const group = groups.get(flag.message)
    if (group) group.count++
    else {
      groups.set(flag.message, {
        message: flag.message,
        count: 1,
        section: guideSection(flag.url),
      })
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count)
}

/** The commands of the next steps, one per line, for the clipboard. */
export function stepCommands(
  dryRun: boolean,
  project?: RunResult['project'],
  edits?: number,
): string[] {
  return nextSteps({ dryRun, project, edits }).flatMap(
    (step) => step.command ?? [],
  )
}

interface Layout {
  /** Rows between sections. */
  gap: number
  /** A blank row between next steps. */
  stepGap: boolean
  decisions: number
  errors: number
}

function title(model: SummaryModel, ms: number): Line {
  const { result, dryRun, versions, runMs } = model
  const errors = result.errors.length
  const head = clamp(ms / 350)
  const text = dryRun
    ? `Previewed the move to Cerberus ${versions.target}`
    : result.unwritten
      ? 'Wrote nothing: a file could not be written'
      : errors
        ? `Migrated to Cerberus ${versions.target}, with errors`
        : `Migrated to Cerberus ${versions.target}`
  const stats = [
    `${plural(result.changed.length, 'file')}${dryRun || result.unwritten ? ' would change' : ''}`,
    plural(result.edits.length, 'edit'),
    `${(runMs / 1000).toFixed(1)}s`,
    errors ? plural(errors, 'error') : dryRun ? 'nothing written' : 'no errors',
  ].join('  ·  ')
  return [
    seg(errors ? '!   ' : '✓   ', mix(t.hot, t.a60, clamp(ms / 600)), {
      bold: Boolean(errors),
    }),
    seg(text, mix(t.bg, t.a20, head), { bold: true }),
    seg(`      ${stats}`, mix(t.bg, t.muted, clamp((ms - 200) / 400))),
  ]
}

function breakdown(page: Page, model: SummaryModel, ms: number): Line[] {
  const { transforms, result } = model
  const barK = easeOut((ms - 250) / 800)
  const width = page.w - 4
  const edits = transforms.map((tr) => result.counts[tr.name].edits)
  const total = edits.reduce((a, b) => a + b, 0)
  const widths = edits.map((n) =>
    total ? Math.max(1, Math.round((n / total) * width)) : 0,
  )
  // The last segment takes the rounding remainder, so the bar is exactly `width`
  widths[widths.length - 1] = Math.max(
    0,
    width - widths.slice(0, -1).reduce((a, b) => a + b, 0),
  )
  const lit = total ? Math.round(width * barK) : 0
  let start = 0
  const bar: Line = widths.flatMap((full, i) => {
    const on = Math.max(0, Math.min(full, lit - start))
    start += full
    return [
      seg('⠶'.repeat(on), SHADES[i % SHADES.length]),
      seg('⠒'.repeat(full - on), t.rule),
    ]
  })
  const legend: Line = transforms.flatMap((tr, i) => [
    ...(i ? [space(5)] : []),
    seg('● ', SHADES[i % SHADES.length]),
    seg(tr.name.split('/')[1], t.sub),
    seg(`  ${Math.round(edits[i] * barK)}`, t.muted),
  ])
  return [
    indent(page, [space(4), ...bar]),
    [],
    indent(page, [space(4), ...legend]),
  ]
}

function decisionsPanel(
  page: Page,
  model: SummaryModel,
  ms: number,
  limit: number,
): Line[] {
  const flags = model.result.flags
  const groups = decisionGroups(flags)
  const count = Math.round(flags.length * easeOut((ms - 250) / 800))
  const shown = groups.slice(
    0,
    groups.length > limit ? Math.max(1, limit - 1) : limit,
  )
  const hidden = groups.length - shown.length
  const rows: Line[] = flags.length
    ? [
        ...shown.flatMap((group, i) =>
          reveal(ms, D_AT + 250 + i * 90, [
            row(page.w, [
              {
                content: seg(String(group.count).padStart(2), t.a50),
                width: 4,
              },
              { content: seg(clean(group.message), t.text) },
              {
                content: seg(`guide ${group.section}`, t.faint),
                width: 14,
                align: 'right',
              },
            ]),
          ]),
        ),
        ...(hidden
          ? reveal(ms, D_AT + 250 + shown.length * 90, [
              [
                space(4),
                seg(
                  `and ${plural(hidden, 'more kind')}: see the report`,
                  t.faint,
                ),
              ],
            ])
          : []),
        [],
        ...reveal(ms, D_AT + 750, [
          [
            space(4),
            seg('Search for ', t.muted),
            seg('TODO(cerberus-v2)', t.a40),
            seg(
              '. Each comment links to its section of the migration guide.',
              t.muted,
            ),
          ],
        ]),
      ]
    : reveal(ms, D_AT + 250, [
        [space(4), seg('Nothing needs a decision.', t.muted)],
      ])
  return panel(page, {
    title: 'Needs a decision',
    aside: plural(count, 'TODO'),
    ms,
    at: D_AT,
    rows,
  })
}

function errorsPanel(
  page: Page,
  model: SummaryModel,
  ms: number,
  limit: number,
): Line[] {
  const { errors } = model.result
  if (!errors.length) return []
  const shown = errors.slice(
    0,
    errors.length > limit ? Math.max(0, limit - 1) : limit,
  )
  const hidden = errors.length - shown.length
  return [
    ...panel(page, {
      title: 'Could not transform',
      aside: plural(errors.length, 'file'),
      ms,
      at: D_AT - 200,
      rows: [
        ...shown.map((error): Line => [
          space(4),
          seg(clean(error.file), t.a40),
          seg(`  ${error.transform}: ${clean(error.message)}`, t.muted),
        ]),
        ...(hidden
          ? [[space(4), seg(`and ${hidden} more: see the report`, t.faint)]]
          : []),
      ],
    }),
    [],
  ]
}

function stepsPanel(
  page: Page,
  model: SummaryModel,
  ms: number,
  stepGap: boolean,
): Line[] {
  const steps = nextSteps({
    dryRun: model.dryRun,
    unscanned: model.result.unscanned?.length,
    paths: rewrittenPaths(model.result.edits),
    project: model.result.project,
    edits: model.result.edits.length,
  })
  const flash = ms > N_AT + 450 ? clamp(1 - (ms - (N_AT + 450)) / 700) : 0
  const rows = steps.flatMap((step, i) => {
    const lines: Line[] = [
      row(page.w, [
        { content: seg(String(i + 1), t.a60, { bold: true }), width: 4 },
        { content: seg(step.title, t.sub) },
        {
          content: seg(`guide ${guideSection(step.url)}`, t.faint),
          width: 18,
          align: 'right',
        },
      ]),
      // The snippet first: it's what to add before the command runs
      ...(step.snippet?.split('\n') ?? []).map((line) => [
        space(4),
        seg(line, t.a30),
      ]),
      ...(step.command
        ? [[space(4), seg('$ ', t.faint), seg(step.command, t.a20)]]
        : []),
    ]
    const gap = stepGap && i < steps.length - 1 ? blank() : []
    return reveal(ms, N_AT + 250 + i * 100, [...lines, ...gap])
  })
  return panel(page, {
    title: 'Next steps',
    cta: true,
    ms,
    at: N_AT,
    flash,
    rows,
  })
}

function footer(page: Page, model: SummaryModel, ms: number): Line[] {
  const hints: KeyHint[] = [
    { key: 'c', label: 'copy commands', primary: true },
    ...('file' in model.report ? [{ key: 'r', label: 'open report' }] : []),
    { key: 'g', label: 'open guide' },
    ...(model.result.changed.length ? [{ key: 'd', label: 'view diff' }] : []),
    { key: 'q', label: 'done' },
  ]
  const notice =
    model.notice && ms - model.notice.at < NOTICE_MS
      ? [space(6), seg(model.notice.text, t.a40)]
      : []
  const report: Line[] =
    'file' in model.report
      ? [
          [seg('Report saved to ', t.faint), seg(model.report.file, t.sub)],
          [seg('Hand it to an agent to work through the decisions.', t.faint)],
        ]
      : [
          [
            seg(
              `Could not write the report: ${clean(model.report.error)}`,
              t.a40,
            ),
          ],
        ]
  return [
    ...reveal(ms, N_AT + 700, [indent(page, [...keys(hints), ...notice])]),
    [],
    ...reveal(
      ms,
      N_AT + 800,
      report.map((line) => indent(page, line)),
    ),
  ]
}

function build(model: SummaryModel, frame: Frame, layout: Layout): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const gap = blank(layout.gap)
  return [
    [],
    header(page, { to: model.versions.target, right: shownPaths(model.paths) }),
    ...gap,
    indent(page, title(model, ms)),
    ...gap,
    ...breakdown(page, model, ms),
    ...gap,
    ...errorsPanel(page, model, ms, layout.errors),
    ...decisionsPanel(page, model, ms, layout.decisions),
    [],
    ...stepsPanel(page, model, ms, layout.stepGap),
    [],
    ...footer(page, model, ms),
  ]
}

/**
 * The roomiest layout that fits the window. Spacing goes before decisions:
 * at least five kinds (then three, then one) stay listed while gaps shrink.
 */
export function summaryFrame(model: SummaryModel, frame: Frame): Line[] {
  const groups = decisionGroups(model.result.flags).length
  const errors = model.result.errors.length
  const spacings = [
    [2, true],
    [1, true],
    [1, false],
  ] as const
  let lines: Line[] = []
  for (const keep of [5, 3, 1]) {
    for (const [gap, stepGap] of spacings) {
      for (let decisions = Math.min(groups, 8); ; decisions--) {
        const shown = Math.max(1, decisions)
        lines = build(model, frame, {
          gap,
          stepGap,
          decisions: shown,
          errors: Math.min(errors, Math.max(2, shown)),
        })
        if (lines.length <= frame.rows) return lines
        if (decisions <= Math.min(keep, groups)) break
      }
    }
  }
  return lines
}

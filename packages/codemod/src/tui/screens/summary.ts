/**
 * The summary: what changed per transform, then, agent first, how an agent
 * with the migration skill finishes the migration (the primary call to
 * action) and the short list only a person can do. `m` swaps those for the
 * spots that need a decision and the next steps by hand. It reads the run
 * result and `nextSteps()`, the same data as the plain summary and the report.
 */
import { guideSection } from '../../guide'
import { handoff, personItems } from '../../handoff'
import { nextSteps, rewrittenPaths } from '../../next-steps'
import { AGENT_PROMPT, skillPlaces } from '../../skill'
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
  return nextSteps({ dryRun, project, edits })
    .filter((step) => step.id !== 'agent')
    .flatMap((step) => step.command ?? [])
}

/** The run's next steps, as the summary shows them. */
function stepsOf(model: SummaryModel) {
  return nextSteps({
    dryRun: model.dryRun,
    unscanned: model.result.unscanned?.length,
    paths: rewrittenPaths(model.result.edits),
    project: model.result.project,
    edits: model.result.edits.length,
    written: !model.result.unwritten,
  })
}

/** Whether the agent view offers the skill: a written run with steps left. */
export function offersAgent(model: SummaryModel): boolean {
  return stepsOf(model).some((step) => step.id === 'agent')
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
  const steps = stepsOf(model).filter((step) => step.id !== 'agent')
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
    title: offersAgent(model) ? 'Next steps by hand' : 'Next steps',
    cta: true,
    ms,
    at: N_AT,
    flash,
    rows,
  })
}

function agentPanel(
  page: Page,
  model: SummaryModel,
  ms: number,
  gaps: boolean,
): Line[] {
  const { flags } = model.result
  const { fixes, checks } = handoff(flags)
  const flash = ms > N_AT + 450 ? clamp(1 - (ms - (N_AT + 450)) / 700) : 0
  const step = (n: string, line: Line): Line => [
    space(4),
    seg(n.padEnd(4), t.a60, { bold: true }),
    ...line,
  ]
  const skill = model.skill
  const added = skill && 'dirs' in skill
  const rows: Line[] = model.dryRun
    ? [
        [
          space(4),
          seg('Run again without --dry-run, then press ', t.sub),
          seg('enter', t.a20, { bold: true }),
          seg(
            ' on this screen: the codemod upgrades the packages and hands the rest to your agent.',
            t.sub,
          ),
        ],
      ]
    : [
        [
          space(4),
          seg('Press ', t.sub),
          seg('enter', t.a20, { bold: true }),
          seg(' and the codemod will:', t.sub),
        ],
        ...(gaps ? [[]] : []),
        step('1', [
          seg(
            `Upgrade Cerberus and Panda with ${model.result.project?.packageManager ?? 'npm'}, then run panda codegen`,
            t.text,
          ),
        ]),
        added
          ? step('2', [
              seg('Use the migration skill in ', t.text),
              seg(skillPlaces(skill.dirs), t.a30),
            ])
          : step('2', [seg('Add the migration skill for your agent', t.text)]),
        ...(skill && 'error' in skill
          ? [[space(8), seg(`Could not add it: ${clean(skill.error)}`, t.a40)]]
          : []),
        model.agent
          ? step('3', [
              seg('Open Claude Code with ', t.text),
              seg(`"${AGENT_PROMPT}"`, t.a20, { bold: true }),
            ])
          : step('3', [
              seg('Print the prompt for your agent: ', t.text),
              seg(`"${AGENT_PROMPT}"`, t.a20, { bold: true }),
            ]),
        ...(gaps ? [[]] : []),
        [
          space(8),
          seg(
            `The agent fixes ${plural(fixes + checks, 'TODO')} and the type errors, and checks §6.`,
            t.muted,
          ),
        ],
        [
          space(8),
          seg(
            "It re-runs this codemod until it's clean, then walks you through what's left.",
            t.muted,
          ),
        ],
      ]
  return panel(page, {
    title: 'Let your agent finish',
    aside: flags.length
      ? `${fixes + checks} of ${plural(flags.length, 'TODO')}`
      : undefined,
    cta: true,
    ms,
    at: D_AT,
    flash,
    rows: rows.flatMap((line, i) => reveal(ms, D_AT + 250 + i * 60, [line])),
  })
}

function peoplePanel(
  page: Page,
  model: SummaryModel,
  ms: number,
  limit: number,
): Line[] {
  const items = personItems({
    flags: model.result.flags,
    errors: model.result.errors,
    // Enter does the install: nothing to approve by hand
    install: false,
  })
  const shown = items.slice(
    0,
    items.length > limit ? Math.max(1, limit - 1) : limit,
  )
  const hidden = items.length - shown.length
  const rows: Line[] = [
    ...shown.flatMap((item, i) =>
      reveal(ms, N_AT + 250 + i * 90, [
        row(page.w, [
          {
            content: seg(
              item.count === undefined ? '·' : String(item.count).padStart(2),
              t.a50,
            ),
            width: 4,
          },
          { content: seg(clean(item.text), t.text) },
          {
            content: seg(item.section ? `guide ${item.section}` : '', t.faint),
            width: 14,
            align: 'right',
          },
        ]),
      ]),
    ),
    ...(hidden
      ? reveal(ms, N_AT + 250 + shown.length * 90, [
          [space(4), seg(`and ${hidden} more: press m`, t.faint)],
        ])
      : []),
  ]
  return panel(page, {
    title: 'Only you',
    aside: plural(items.length, 'thing'),
    ms,
    at: N_AT,
    rows,
  })
}

function footer(page: Page, model: SummaryModel, ms: number): Line[] {
  const agent = offersAgent(model)
  const manual = !agent || model.manual
  const added = Boolean(model.skill && 'dirs' in model.skill)
  const hints: KeyHint[] = [
    ...(agent && !manual
      ? [{ key: 'enter', label: 'let the agent finish', primary: true }]
      : []),
    ...(agent && !added && !manual
      ? [{ key: 's', label: 'only add skill' }]
      : []),
    manual
      ? { key: 'c', label: 'copy commands', primary: !agent || model.manual }
      : { key: 'c', label: 'copy prompt' },
    ...(agent ? [{ key: 'm', label: model.manual ? 'agent' : 'by hand' }] : []),
    ...('file' in model.report ? [{ key: 'r', label: 'open report' }] : []),
    { key: 'g', label: 'open guide' },
    ...(model.result.changed.length ? [{ key: 'd', label: 'view diff' }] : []),
    { key: 'q', label: 'done' },
  ]
  const notice =
    model.notice && ms - model.notice.at < NOTICE_MS
      ? [seg(model.notice.text, t.a40)]
      : []
  const report: Line[] =
    'file' in model.report
      ? [
          [seg('Report saved to ', t.faint), seg(model.report.file, t.sub)],
          [seg('The agent reads it to work through the TODOs.', t.faint)],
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
    ...reveal(ms, N_AT + 700, [indent(page, keys(hints))]),
    // A key's notice gets its own row: the keys fill a narrow window
    notice.length ? indent(page, notice) : [],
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
    ...(offersAgent(model) && !model.manual
      ? [
          ...agentPanel(page, model, ms, layout.stepGap),
          [],
          ...peoplePanel(page, model, ms, layout.decisions),
        ]
      : [
          ...decisionsPanel(page, model, ms, layout.decisions),
          [],
          ...stepsPanel(page, model, ms, layout.stepGap),
        ]),
    [],
    ...footer(page, model, ms),
  ]
}

/**
 * The roomiest layout that fits the window. Spacing goes before decisions:
 * at least five kinds (then three, then one) stay listed while gaps shrink.
 */
export function summaryFrame(model: SummaryModel, frame: Frame): Line[] {
  const groups =
    offersAgent(model) && !model.manual
      ? personItems({
          flags: model.result.flags,
          errors: model.result.errors,
          install: true,
        }).length
      : decisionGroups(model.result.flags).length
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

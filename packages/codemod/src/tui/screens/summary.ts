/**
 * The summary: what changed per transform, what's left, and the two ways to
 * finish, with Claude Code or by hand. A run with nothing to finish
 * (a dry run, a clean re-run) lists its decisions and next steps instead. It
 * reads the run result and `nextSteps()`, the same data as the plain summary
 * and the report.
 */
import { guideSection } from '../../guide'
import { nextSteps, rewrittenPaths } from '../../next-steps'
import { skillPlaces } from '../../skill'
import type { RunResult } from '../../run'
import type { Flag } from '../../types'
import { numeral } from '../art/numerals'
import { fireLine } from '../art/underworld'
import { mix } from '../color'
import {
  pathCards,
  sharedLine,
  type Outlook,
  type PathsModel,
} from '../guided/cards'
import { wrap } from '../guided/chrome'
import { fit, lineWidth, row, seg, space, type Line } from '../line'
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

/** Whether there is something to finish: a written run with steps left. */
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
  /** Leave out the transforms and the large numbers: a short window. */
  short?: boolean
  /** Rows of fire over the next steps. */
  fire?: number
  /** More space around the fire. */
  air?: boolean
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

/** Parts with no root around them, for a run without the way to finish. */
function crashesPanel(
  page: Page,
  model: SummaryModel,
  ms: number,
  limit: number,
): Line[] {
  const crashes = (model.result.rootless ?? []).filter(
    (spot) => spot.verdict === 'crash',
  )
  if (!crashes.length) return []
  const shown = crashes.slice(
    0,
    crashes.length > limit ? Math.max(1, limit - 1) : limit,
  )
  const hidden = crashes.length - shown.length
  return [
    ...panel(page, {
      title: 'Will crash',
      aside: plural(crashes.length, 'part'),
      ms,
      at: D_AT - 200,
      rows: [
        ...shown.map((spot): Line => [
          space(4),
          seg(`<${spot.part}> outside <${spot.root}>`, t.a40),
          seg(`  ${clean(spot.file)}:${spot.line}`, t.muted),
        ]),
        ...(hidden
          ? [[space(4), seg(`and ${hidden} more: see the report`, t.faint)]]
          : []),
      ],
    }),
    [],
  ]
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
    title: 'Next steps',
    cta: true,
    ms,
    at: N_AT,
    flash,
    rows,
  })
}

/** One mark per TODO, as many as fit: `◆◆◆◆◆◆ +12`. */
function pips(count: number, width: number, lit: number, color: string): Line {
  const room = Math.floor(width / 2)
  const shown = count > room ? Math.max(1, room - 3) : count
  return [
    ...Array.from({ length: shown }, (_, i) =>
      seg('◆ ', i < lit * shown ? color : t.rule),
    ),
    ...(count > shown ? [seg(`+${count - shown}`, t.faint)] : []),
  ]
}

/**
 * What the run left, by who settles it: a tally in large numbers. Nothing like
 * the bar above it, which is what the run did.
 */
function tally(
  page: Page,
  outlook: Outlook,
  ms: number,
  large: boolean,
): Line[] {
  const { automatic, choices, choicePlaces } = outlook
  const guided = outlook.guided + (outlook.crashes ?? 0)
  const parts = [
    {
      count: automatic,
      text: 'fixed for you',
      detail: 'by the codemod, next',
      color: t.a50,
    },
    {
      count: guided,
      text: guided === 1 ? 'needs an edit' : 'need an edit',
      detail: 'or a yes',
      color: t.a30,
    },
    {
      count: choices,
      text: choices === 1 ? 'choice' : 'choices',
      detail: `about looks, in ${plural(choicePlaces, 'place')}`,
      color: t.hot,
    },
  ].filter(({ count }) => count)
  if (!parts.length) {
    return [
      indent(page, [
        space(4),
        seg('No TODOs left. ', t.text),
        seg('The upgrade and the type errors come next.', t.muted),
      ]),
    ]
  }
  const room = page.w - 4
  const width = Math.floor(room / 3)
  if (!large || width < 26) {
    const inline = parts.flatMap(({ count, text, color }, i): Line => [
      ...(i ? [space(4)] : []),
      seg(String(count), color, { bold: true }),
      seg(` ${text}`, t.muted),
    ])
    return [indent(page, [space(4), ...inline])]
  }
  const blocks = parts.map((part, i) => {
    const age = ms - D_AT - 150 - i * 160
    const k = easeOut(age / 700)
    // The numbers count up and cool down
    const heat = clamp(1 - (age - 300) / 900)
    const number = numeral(part.count * k, (down) =>
      mix(t.bg, mix(mix(part.color, t.a70, down * 0.55), t.hot, heat), k),
    )
    const digits = String(part.count).length * 5 + 1
    const words: Line[] = [
      [seg(part.text, mix(t.bg, t.text, k), { bold: true })],
      [seg(part.detail, mix(t.bg, t.muted, k))],
      pips(
        part.count === choices && part.text.startsWith('choice')
          ? choicePlaces
          : part.count,
        width - digits - 3,
        k,
        mix(part.color, t.a80, 0.35),
      ),
    ]
    return number.map((line, row) =>
      fit([...fit(line, digits), space(1), ...words[row]], width),
    )
  })
  return [0, 1, 2].map((row) =>
    indent(page, [space(4), ...blocks.flatMap((block) => block[row])]),
  )
}

const pathsOf = (model: SummaryModel): PathsModel => ({
  cursor: model.cursor ?? 0,
  movedAt: model.movedAt,
  claude: Boolean(model.agent),
  outlook: model.outlook ?? {
    automatic: 0,
    guided: model.result.flags.length,
    choices: 0,
    choicePlaces: 0,
  },
})

/** A line in the middle of the page. */
const middle = (page: Page, line: Line) =>
  indent(page, [
    space(Math.max(0, Math.floor((page.w - lineWidth(line)) / 2))),
    ...line,
  ])

/**
 * What's left, then the way over the fire: the next steps. They are centered
 * and lit, so they read as the place to act and not as more of the summary.
 */
function finishSection(
  page: Page,
  model: SummaryModel,
  ms: number,
  layout: Layout,
): Line[] {
  const paths = pathsOf(model)
  const gap = layout.stepGap ? blank() : []
  const age = ms - N_AT
  const fire = layout.fire ?? 0
  const heading = page.w >= 60 ? [...'NEXT STEPS'].join(' ') : 'NEXT STEPS'
  return [
    ...reveal(ms, D_AT, [
      indent(page, [
        seg('LEFT TO SETTLE', t.a60),
        seg(`   ${plural(model.result.flags.length, 'TODO')}`, t.muted),
      ]),
    ]),
    ...(layout.short ? [] : gap),
    ...reveal(ms, D_AT + 150, tally(page, paths.outlook, ms, !layout.short)),
    ...blank(layout.air ? 2 : layout.stepGap ? 1 : 0),
    ...(fire
      ? age < 0
        ? blank(fire)
        : fireLine(page.cols, fire, ms, easeOut(age / 1100))
      : blank()),
    ...blank(layout.air ? 1 : 0),
    ...reveal(ms, N_AT + 250, [
      middle(page, [
        seg(heading, mix(t.hot, t.a30, clamp((age - 250) / 900)), {
          bold: true,
        }),
      ]),
      ...gap,
      ...(layout.short ? [] : wrap(sharedLine(paths), page.w - 4)).map((text) =>
        middle(page, [seg(text, t.sub)]),
      ),
      ...gap,
    ]),
    ...pathCards(page, paths, ms, N_AT + 400, !layout.stepGap),
  ]
}

function footer(page: Page, model: SummaryModel, ms: number): Line[] {
  const agent = offersAgent(model)
  const hints: KeyHint[] = agent
    ? [
        { key: 'enter', label: 'start', primary: true },
        { key: '←→', label: 'choose' },
        ...(model.result.changed.length ? [{ key: 'd', label: 'diff' }] : []),
        ...('file' in model.report ? [{ key: 'r', label: 'report' }] : []),
        { key: 'g', label: 'guide' },
        { key: 'q', label: 'later' },
      ]
    : [
        { key: 'c', label: 'copy commands', primary: true },
        ...('file' in model.report ? [{ key: 'r', label: 'open report' }] : []),
        { key: 'g', label: 'open guide' },
        ...(model.result.changed.length
          ? [{ key: 'd', label: 'view diff' }]
          : []),
        { key: 'q', label: 'done' },
      ]
  const notice =
    model.notice && ms - model.notice.at < NOTICE_MS
      ? [seg(model.notice.text, t.a40)]
      : []
  const { skill } = model
  const added: Line[] = !skill
    ? []
    : 'dirs' in skill
      ? [
          [
            seg(
              `Added the migration skill to ${skillPlaces(skill.dirs)}`,
              t.faint,
            ),
          ],
        ]
      : [[seg(`Could not add the skill: ${clean(skill.error)}`, t.a40)]]
  const report: Line[] =
    'file' in model.report
      ? [[seg('Report saved to ', t.faint), seg(model.report.file, t.sub)]]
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
      [...report, ...added].map((line) => indent(page, line)),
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
    ...(layout.short ? [] : [...breakdown(page, model, ms), ...gap]),
    ...errorsPanel(page, model, ms, layout.errors),
    ...(offersAgent(model)
      ? finishSection(page, model, ms, layout)
      : [
          ...crashesPanel(page, model, ms, Math.max(1, layout.errors)),
          ...decisionsPanel(page, model, ms, layout.decisions),
          [],
          ...stepsPanel(page, model, ms, layout.stepGap),
        ]),
    [],
    ...footer(page, model, ms),
  ]
}

/** The summary with the two ways to finish, as roomy as the window allows. */
function finishFrame(
  model: SummaryModel,
  frame: Frame,
  errors: number,
): Line[] {
  const layouts = [
    { gap: 2, stepGap: true, fire: 5, air: true },
    { gap: 2, stepGap: true, fire: 4 },
    { gap: 2, stepGap: true, fire: 3 },
    { gap: 1, stepGap: true, fire: 3 },
    { gap: 1, stepGap: true, fire: 2 },
    { gap: 1, stepGap: false, fire: 2 },
    { gap: 1, stepGap: false, fire: 0, short: true },
  ]
  let lines: Line[] = []
  for (const layout of layouts) {
    lines = build(model, frame, {
      ...layout,
      decisions: 1,
      errors: Math.min(errors, 2),
    })
    if (lines.length <= frame.rows) break
  }
  return lines
}

/**
 * The roomiest layout that fits the window. Spacing goes before decisions:
 * at least five kinds (then three, then one) stay listed while gaps shrink.
 */
export function summaryFrame(model: SummaryModel, frame: Frame): Line[] {
  const errors = model.result.errors.length
  if (offersAgent(model)) return finishFrame(model, frame, errors)
  const groups = decisionGroups(model.result.flags).length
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

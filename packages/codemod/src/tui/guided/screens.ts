/**
 * The guided screens: the upgrade, the cards, the choices with their
 * sketches, the spots to look at, and the end.
 */
import type { ChoiceSite } from '../../guided/choices'
import {
  SCENES,
  SKETCH_ROWS,
  sceneValues,
  type Sketch,
} from '../../guided/scenes'
import { ROOT_LOOKS } from '../../guided/roots'
import { SKETCH_COLORS } from '../../guided/preview-styles'
import { mix } from '../color'
import {
  fit,
  lineWidth,
  row,
  seg,
  space,
  truncateStart,
  withBackground,
  type Line,
} from '../line'
import { clamp } from '../math'
import type { Frame } from '../model'
import {
  blank,
  clean,
  dotBar,
  dotRule,
  indent,
  pageOf,
  panel,
  plural,
  reveal,
  spinner,
  t,
  type KeyHint,
  type Page,
} from '../widgets'
import { beside, bottom, codeRows, fadeIn, roomiest, top, wrap } from './chrome'
import {
  celebrates,
  type BehaviorModel,
  type CardModel,
  type ChoiceModel,
  type DoneModel,
  type LookGroup,
  type Shell,
  type TasksModel,
} from './model'

const undo = (shell: Shell): KeyHint[] =>
  shell.canUndo ? [{ key: 'u', label: 'undo' }] : []

// --- The upgrade and the final checks ---------------------------------------

const LOG_ROWS = 6

export function tasksFrame(
  shell: Shell,
  model: TasksModel,
  frame: Frame,
): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const done = model.tasks.filter((task) =>
    ['done', 'skipped', 'failed'].includes(task.status),
  ).length
  const titleWidth = Math.min(48, Math.floor(page.w * 0.55))
  const tasks = model.tasks.map((task, i): Line => {
    const { start, end } = model.times[task.id] ?? {}
    const pop = end === undefined ? 0 : clamp(1 - (ms - end) / 500)
    const icon =
      task.status === 'running'
        ? seg(spinner(ms), t.a30)
        : task.status === 'done'
          ? seg('✓', mix(t.a60, t.hot, pop))
          : task.status === 'failed'
            ? seg('!', t.a40, { bold: true })
            : task.status === 'skipped'
              ? seg('–', t.faint)
              : seg('·', t.rule)
    const seconds =
      task.status === 'running' && start !== undefined
        ? Math.floor((ms - start) / 1000)
        : 0
    const color =
      task.status === 'running'
        ? t.a20
        : task.status === 'waiting' || task.status === 'skipped'
          ? t.faint
          : t.text
    return fadeIn(
      indent(
        page,
        row(page.w, [
          { content: icon, width: 4 },
          { content: seg(task.title, color), width: titleWidth },
          {
            content: seg(
              clean(task.detail ?? ''),
              task.status === 'failed' ? t.a40 : t.muted,
            ),
          },
          {
            content: seg(seconds >= 3 ? `${seconds}s` : '', t.faint),
            width: 6,
            align: 'right',
          },
        ]),
      ),
      clamp((ms - 120 - i * 60) / 300),
    )
  })
  const { failed } = model
  const log = model.log.slice(-LOG_ROWS)
  const live = panel(page, {
    title: 'Live',
    aside: 'what the commands print',
    ms,
    at: 200,
    rows: Array.from({ length: LOG_ROWS }, (_, i): Line => {
      const text = log[i - (LOG_ROWS - log.length)]
      const age = LOG_ROWS - 1 - i
      return text === undefined
        ? []
        : [
            seg(age ? '·   ' : '›   ', mix(t.bg, age ? t.a90 : t.a60, 1)),
            seg(clean(text), mix(t.bg, age ? t.faint : t.sub, 1 - age * 0.12)),
          ]
    }),
  })
  const problem = failed
    ? panel(page, {
        title: failed.title,
        cta: true,
        rows: [
          ...wrap(failed.detail, page.w).map((text) => [seg(text, t.text)]),
          ...log.map((text): Line => [seg('    '), seg(clean(text), t.muted)]),
          ...(failed.log
            ? [[], [seg('The whole log: ', t.muted), seg(failed.log, t.a30)]]
            : []),
        ],
      })
    : live
  const hints: KeyHint[] = failed
    ? [
        { key: 'enter', label: 'try again', primary: true },
        { key: 'l', label: 'open the log' },
        { key: 'g', label: 'guide' },
        { key: 'q', label: 'stop here' },
      ]
    : [
        {
          key: 'ctrl+c',
          label: model.stopping
            ? 'stopping after this step…'
            : 'stop after this step: you can come back',
        },
      ]
  return roomiest(
    (squeeze, air) => [
      ...top(page, shell, ms, air),
      indent(page, [
        ...dotBar(
          done / model.tasks.length,
          Math.min(40, page.w - 20),
          !failed && done < model.tasks.length,
          ms,
        ),
        seg(`   ${done} of ${model.tasks.length}`, t.muted),
      ]),
      ...blank(air ? 2 : 1),
      ...tasks.flatMap((line, i) =>
        squeeze < 1 && i < tasks.length - 1 ? [line, []] : [line],
      ),
      ...blank(squeeze < 1 ? 2 : 1),
      ...(squeeze < 2 || failed ? problem : []),
      ...bottom(page, shell, hints, ms),
    ],
    frame,
    3,
  )
}

// --- Cards: TODOs and type errors -------------------------------------------

export function cardFrame(
  shell: Shell,
  model: CardModel,
  frame: Frame,
): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const age = ms - model.at
  const where = truncateStart(clean(model.where), Math.floor(page.w * 0.6))
  const build = (squeeze: number, air: boolean): Line[] => {
    const code = codeRows(
      model.code,
      page.w,
      age,
      [Infinity, 14, 9, 5, 3][squeeze],
    )
    const gap = squeeze < 3 ? [[] as Line] : []
    const content = [
      ...wrap(model.title, page.w).map((text) => ({
        line: [seg(text, t.a20, { bold: true })] as Line,
      })),
      ...gap.map((line) => ({ line })),
      ...code,
      ...(model.note
        ? [
            ...gap.map((line) => ({ line })),
            ...wrap(model.note, page.w).map((text) => ({
              line: [seg(text, t.sub)] as Line,
            })),
          ]
        : []),
    ].map(({ line, ...rest }) => ({
      line: fadeIn(line, clamp((age + 60) / 200)),
      ...rest,
    }))
    const hints: KeyHint[] = [
      { key: 'enter', label: model.action.label, primary: true },
      ...(model.action.label.startsWith('open')
        ? []
        : [{ key: 'e', label: 'open in editor' }]),
      ...(model.extra === 'todo' && !model.action.ready
        ? [{ key: 'x', label: 'no change needed' }]
        : []),
      ...(model.extra === 'type' || model.extra === 'crash'
        ? [{ key: 'c', label: 'check again' }]
        : []),
      { key: 's', label: 'skip' },
      ...(model.total > 1 ? [{ key: '←→', label: 'browse' }] : []),
      ...undo(shell),
      { key: 'g', label: 'guide' },
      { key: 'q', label: 'stop here' },
    ]
    const bar = Math.min(40, page.w - 24)
    return [
      ...top(page, shell, ms, air),
      indent(page, [
        ...dotBar((model.index - 1) / model.total, bar, false, ms),
        seg(`   ${model.index}`, t.text),
        seg(` of ${model.total}`, t.muted),
        ...(model.checking
          ? [
              seg(`      ${spinner(ms)} `, t.a30),
              seg('checking your edit', t.a40),
            ]
          : []),
      ]),
      ...gap,
      ...blank(air ? 1 : 0),
      ...panel(page, {
        title: model.kind,
        cta: true,
        aside: where,
        flash: clamp(1 - age / 350),
        rows: content,
      }),
      ...bottom(page, shell, hints, ms),
    ]
  }
  return roomiest(build, frame, 5)
}

// --- Choices ----------------------------------------------------------------

const INK = SKETCH_COLORS.page.bg

/** A sketch centered on the page color, `width` wide and `rows` tall. */
function stage(sketch: Sketch, width: number, rows: number, k: number): Line[] {
  const widest = Math.max(...sketch.lines.map(lineWidth))
  const left = Math.max(1, Math.floor((width - widest) / 2))
  const above = Math.floor((rows - sketch.lines.length) / 2)
  return Array.from({ length: rows }, (_, i) =>
    withBackground(
      fadeIn(
        fit([space(left), ...(sketch.lines[i - above] ?? [])], width),
        k,
        INK,
      ),
      INK,
    ),
  )
}

const codeStage = (code: string, width: number, rows: number, k: number) =>
  Array.from({ length: rows }, (_, i): Line => {
    const lines = code.replaceAll('\t', '  ').split('\n')
    const more = lines.length > rows && i === rows - 1
    return withBackground(
      fadeIn(
        fit(
          [
            space(2),
            more
              ? seg(`and ${lines.length - rows + 1} more lines`, t.faint)
              : seg((lines[i] ?? '').replace(/\p{Cc}/gu, ''), t.a20),
          ],
          width,
        ),
        k,
        t.surface,
      ),
      t.surface,
    )
  })

/** The site whose own text the sketch shows: one that spells it out. */
export const shownSite = (sites: ChoiceSite[]) =>
  sites.find((site) => site.values?.text ?? site.values?.label) ??
  sites.find((site) => Object.keys(site.values ?? {}).length) ??
  sites[0]

/** The same choice in the browser: a button, so nobody misses it. */
const browserButton = (scene: boolean): Line => [
  seg(' p ', t.surface, { bg: t.a50, bold: true }),
  seg(' Open in your browser ', t.a20, { bg: t.rule, bold: true }),
  seg(
    scene ? '   The real styles, light and dark' : '   The code side by side',
    t.muted,
  ),
]

export function choiceFrame(
  shell: Shell,
  model: ChoiceModel,
  frame: Frame,
): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const { choice, cursor } = model
  const { preview, options } = choice
  const skipping = cursor === options.length
  const age = ms - model.at
  const moved = ms - model.movedAt
  const wide = page.w >= 62
  const gap = 5
  const half = wide ? Math.floor((page.w - gap) / 2) : page.w
  const scene = 'scene' in preview ? SCENES[preview.scene] : null
  const values = scene ? sceneValues(scene, shownSite(choice.sites).values) : {}
  const option = options[cursor]

  const build = (level: number, air: boolean): Line[] => {
    // The first level is the same as the next one, with more air
    const airy = level === 0
    const squeeze = Math.max(0, level - 1)
    const least = squeeze < 4 ? 5 : 4
    const most = scene ? SKETCH_ROWS + (airy ? 3 : 1) : 9
    const rows = squeeze < 2 ? most : least
    const k = clamp((age + 40) / 320)
    const before =
      scene && 'scene' in preview
        ? scene.before(values, ms)
        : { lines: [], note: 'the code now' }
    const sketch = scene
      ? skipping
        ? { ...before, note: 'stays a TODO for now' }
        : scene.looks[option.look ?? option.id](values, ms)
      : { lines: [], note: skipping ? 'stays as it is' : 'the code after' }
    const swap = clamp((moved + 30) / 220)
    const beforeStage = scene
      ? stage(before, half, rows, k)
      : codeStage((preview as { before: string }).before, half, rows, k)
    const afterStage = scene
      ? stage(sketch, half, rows, Math.min(k, swap))
      : codeStage(
          skipping
            ? (preview as { before: string }).before
            : (option.after ?? ''),
          half,
          rows,
          Math.min(k, swap),
        )
    const caption = (word: string, note: string, lit: boolean): Line => [
      seg(word, lit ? t.a40 : t.muted, { bold: true }),
      seg(`   ${note}`, t.muted),
    ]
    const under = blank(squeeze < 4 ? 1 : 0)
    const left = [
      caption('BEFORE', before.note, false),
      ...under,
      ...beforeStage,
    ]
    const right = [
      caption(skipping ? 'NOT YET' : 'AFTER', sketch.note, true),
      ...under,
      ...afterStage,
    ]
    const arrowRow = 1 + under.length + Math.floor(rows / 2)
    const pictures = wide
      ? beside(left, right, [half, half], gap).map((line, i) =>
          i === arrowRow
            ? // The arrow leans toward the option as it changes
              [
                ...fit(left[i] ?? [], half),
                space(moved < 160 ? 1 : 2),
                seg('→', mix(t.a20, t.a60, clamp(moved / 400)), { bold: true }),
                space(gap - (moved < 160 ? 2 : 3)),
                ...fit(right[i] ?? [], half),
              ]
            : line,
        )
      : [...left, [], ...right]

    const labels = Math.min(
      34,
      Math.max(...options.map((o) => o.label.length), 12) + 4,
    )
    const list = [
      ...options.map((o) => ({
        label: o.label,
        detail: o.detail,
        tag: o.recommended ? 'recommended' : '',
      })),
      {
        label: 'Skip for now',
        detail: 'Keeps the code and its TODO.',
        tag: '',
      },
    ].flatMap((item, i) => {
      const active = i === cursor
      const room = page.w - 3 - labels - 14
      const lines = room >= 24 ? wrap(item.detail, room) : []
      const shown = squeeze < 3 ? lines : lines.slice(0, 1)
      const rowsOf = (shown.length ? shown : ['']).map((text, n) => ({
        line: row(page.w, [
          {
            content: seg(active && !n ? '›' : ' ', t.a40, { bold: true }),
            width: 3,
          },
          {
            content: seg(
              n ? '' : item.label,
              active ? t.a20 : i === options.length ? t.muted : t.sub,
              { bold: active },
            ),
            width: labels,
          },
          { content: seg(text, active ? t.sub : t.faint) },
          {
            content: seg(n ? '' : item.tag, active ? t.a50 : t.a80),
            width: 14,
            align: 'right',
          },
        ]),
        bg: active ? t.surface : undefined,
      }))
      return airy && i < options.length
        ? [...rowsOf, { line: [] as Line }]
        : rowsOf
    })
    const placeRows = model.places
      ? [
          [],
          dotRule(page, `${choice.sites.length} places`, 1),
          ...choice.sites
            .slice(0, squeeze < 2 ? 8 : 3)
            .map((site) =>
              indent(page, [seg(`${clean(site.file)}:${site.line}`, t.sub)]),
            ),
          ...(choice.sites.length > (squeeze < 2 ? 8 : 3)
            ? [
                indent(page, [
                  seg(
                    `and ${choice.sites.length - (squeeze < 2 ? 8 : 3)} more`,
                    t.faint,
                  ),
                ]),
              ]
            : []),
        ]
      : []
    const hints: KeyHint[] = [
      {
        key: 'enter',
        label: skipping
          ? 'skip it for now'
          : page.w < 80
            ? 'apply'
            : `apply to ${plural(choice.sites.length, 'place')}`,
        primary: true,
      },
      // A narrow footer needs the room for undo
      ...(page.w < 80 ? [] : [{ key: '↑↓', label: 'preview' }]),
      { key: 'p', label: 'browser' },
      { key: 'l', label: model.places ? 'hide places' : 'places' },
      ...undo(shell),
      { key: 'q', label: 'stop here' },
    ]
    const count = [
      `choice ${model.index} of ${model.total}`,
      plural(choice.sites.length, 'place'),
    ].join('  ·  ')
    return [
      ...top(page, shell, ms, air),
      ...fadeRows(
        [
          indent(
            page,
            row(page.w, [
              { content: seg(clean(choice.title), t.a20, { bold: true }) },
              {
                content: seg(count, t.muted),
                width: count.length,
                align: 'right',
              },
            ]),
          ),
          ...(airy ? [[]] : []),
          ...wrap(choice.why, Math.min(page.w, 96))
            .slice(0, squeeze < 3 ? 4 : 1)
            .map((text) => indent(page, [seg(text, t.sub)])),
        ],
        age,
      ),
      ...blank(airy ? 2 : 1),
      ...pictures.map((line) => indent(page, line)),
      ...(squeeze < 1 ? [[]] : []),
      ...(squeeze < 4 ? [indent(page, browserButton(Boolean(scene)))] : []),
      ...(squeeze < 3 ? [[]] : []),
      ...panel(page, {
        title: 'How should it look?',
        cta: true,
        tight: squeeze > 4,
        flash: clamp(1 - age / 350),
        rows: list,
      }),
      ...placeRows,
      ...bottom(page, shell, hints, ms),
    ]
  }
  return roomiest(build, frame, 7)
}

const fadeRows = (lines: Line[], age: number) =>
  lines.map((line) => fadeIn(line, clamp((age + 60) / 240)))

// --- Spots to look at -------------------------------------------------------

export function behaviorFrame(
  shell: Shell,
  model: BehaviorModel,
  frame: Frame,
): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const roots = model.groups.some((group) => group.title === ROOT_LOOKS.title)
  const build = (squeeze: number, air: boolean): Line[] => {
    const rows = model.groups.flatMap((group, i) => {
      const active = i === model.cursor
      const places = active ? group.places.slice(0, [6, 3, 1][squeeze]) : []
      const hidden = group.places.length - places.length
      return [
        {
          line: row(page.w, [
            {
              content: seg(active ? '›' : ' ', t.a40, { bold: true }),
              width: 3,
            },
            {
              content: seg(clean(group.title), active ? t.a20 : t.sub, {
                bold: active,
              }),
            },
            {
              content: seg(plural(group.places.length, 'place'), t.muted),
              width: 12,
              align: 'right' as const,
            },
          ]),
          bg: active ? t.surface : undefined,
        },
        ...(active
          ? [
              ...wrap(group.text, page.w - 3).map((text) => ({
                line: [space(3), seg(text, t.sub)] as Line,
              })),
              ...places.map((place) => ({
                line: [space(3), seg(clean(place), t.a30)] as Line,
              })),
              ...(hidden
                ? [
                    {
                      line: [
                        space(3),
                        seg(`and ${hidden} more`, t.faint),
                      ] as Line,
                    },
                  ]
                : []),
              { line: [] as Line },
            ]
          : []),
      ]
    })
    return [
      ...top(page, shell, ms, air),
      ...fadeRows(
        [
          indent(page, [
            seg(
              roots
                ? 'The codemod can’t tell if these are right.'
                : 'Your code is fine here, but it renders a little differently.',
              t.a20,
              {
                bold: true,
              },
            ),
          ]),
          ...wrap(
            'Look at these when you run the app. Nothing here blocks the migration, and the list stays on the last screen.',
            Math.min(page.w, 96),
          ).map((text) => indent(page, [seg(text, t.sub)])),
        ],
        ms,
      ),
      [],
      ...panel(page, {
        title: 'Look at these by eye',
        cta: true,
        ms,
        at: 80,
        rows,
      }),
      ...bottom(
        page,
        shell,
        [
          { key: 'enter', label: 'final checks', primary: true },
          { key: '↑↓', label: 'move' },
          { key: 'e', label: 'open in editor' },
          { key: 'x', label: 'looks right' },
          { key: 'g', label: 'guide' },
          { key: 'q', label: 'stop here' },
        ],
        ms,
      ),
    ]
  }
  return roomiest(build, frame, 3)
}

// --- The end ----------------------------------------------------------------

/** How many things are open: what stands between this and clean. */
export const openCount = ({ result }: DoneModel): number =>
  Math.max(result.todos, result.open.length) +
  (result.types?.length ?? 0) +
  result.crashes.length

export function doneTitle(model: DoneModel, target: string): string {
  const { result } = model
  if (result.clean) return `Your app is on Cerberus ${target}`
  const open = openCount(model)
  if (open) return `On Cerberus ${target}, with ${open} open`
  return result.edits
    ? `On Cerberus ${target}, with v1 code left`
    : `On Cerberus ${target}, with types not checked`
}

/** The codemod never runs the app's build, and always says so. */
export const NOT_BUILT = 'Not checked: your app’s build'

function checkRow(ok: boolean | null, text: string, detail: string): Line {
  return [
    seg(ok ? '✓   ' : ok === null ? '–   ' : '!   ', ok ? t.a60 : t.a40),
    seg(text, t.text),
    seg(`   ${detail}`, t.muted),
  ]
}

const lookRows = (page: Page, groups: LookGroup[], max: number): Line[] => [
  ...groups.slice(0, max).map((group) =>
    row(page.w, [
      {
        content: seg(String(group.places.length).padStart(2), t.a50),
        width: 4,
      },
      { content: seg(clean(group.title), t.text) },
      {
        content: seg(truncateStart(clean(group.places[0]), 40), t.faint),
        width: Math.min(42, Math.floor(page.w / 2)),
        align: 'right',
      },
    ]),
  ),
  ...(groups.length > max
    ? [[space(4), seg(`and ${groups.length - max} more kinds`, t.faint)]]
    : []),
]

export function doneFrame(
  shell: Shell,
  model: DoneModel,
  frame: Frame,
): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const { result, groups } = model
  const types = result.types?.length ?? null
  const headline: Line = [
    seg(result.clean ? '✓   ' : '!   ', mix(t.hot, t.a60, clamp(ms / 700)), {
      bold: true,
    }),
    seg(doneTitle(model, shell.target), mix(t.bg, t.a20, clamp(ms / 350)), {
      bold: true,
    }),
  ]
  const checks = [
    checkRow(
      types === null ? null : types === 0,
      types === null
        ? 'Types weren’t checked'
        : types
          ? plural(types, 'new type error')
          : 'No new type errors',
      types === null ? (result.typesError ?? '') : 'against what v1 had',
    ),
    checkRow(
      result.edits === 0 && result.todos === 0,
      result.edits || result.todos
        ? 'The codemod still finds something'
        : 'The codemod finds nothing left',
      `${plural(result.edits, 'edit')}  ·  ${plural(result.todos, 'TODO')}`,
    ),
    checkRow(
      !result.crashes.length,
      result.crashes.length
        ? `${plural(result.crashes.length, 'part')} will crash`
        : 'No part is missing its root',
      result.crashes.length
        ? 'no root around them'
        : 'that the codemod can see',
    ),
    checkRow(
      true,
      `${plural(model.automatic, 'spot')} fixed for you`,
      model.settled ? `${model.settled} more settled on the way` : '',
    ),
    checkRow(null, NOT_BUILT, result.build ?? 'run it before you ship'),
  ]
  const build = (squeeze: number, air: boolean): Line[] => {
    const open = result.open.slice(0, [8, 6, 3, 2][squeeze])
    const hints: KeyHint[] = result.clean
      ? [
          { key: 'enter', label: 'done', primary: true },
          ...(celebrates(frame)
            ? [{ key: 'l', label: 'back to the gate' }]
            : []),
          ...(groups.length ? [{ key: 'c', label: 'copy the list' }] : []),
          { key: 'g', label: 'guide' },
          ...undo(shell),
        ]
      : [
          { key: 'enter', label: 'finish what’s open', primary: true },
          ...(model.agent ? [{ key: 'a', label: 'hand it to Claude' }] : []),
          ...(groups.length ? [{ key: 'c', label: 'copy the list' }] : []),
          { key: 'g', label: 'guide' },
          { key: 'q', label: 'stop here' },
        ]
    return [
      ...top(page, shell, ms, air),
      indent(page, headline),
      [],
      ...checks.flatMap((line, i) =>
        reveal(ms, 300 + i * 160, [indent(page, line)]),
      ),
      [],
      ...(open.length
        ? [
            ...panel(page, {
              title: `Skipped (${result.open.length})`,
              cta: true,
              ms,
              at: 700,
              rows: [
                ...open.map((item) =>
                  row(page.w, [
                    { content: seg(clean(item.text), t.text) },
                    {
                      content: seg(
                        truncateStart(`${clean(item.file)}:${item.line}`, 44),
                        t.faint,
                      ),
                      width: Math.min(46, Math.floor(page.w / 2)),
                      align: 'right',
                    },
                  ]),
                ),
                ...(result.open.length > open.length
                  ? [
                      [
                        seg(
                          `and ${result.open.length - open.length} more`,
                          t.faint,
                        ),
                      ] as Line,
                    ]
                  : []),
              ],
            }),
            [],
          ]
        : []),
      ...(result.crashes.length
        ? [
            ...panel(page, {
              title: `Will crash (${result.crashes.length})`,
              cta: true,
              ms,
              at: 800,
              rows: [
                ...result.crashes.slice(0, [8, 6, 3, 2][squeeze]).map((spot) =>
                  row(page.w, [
                    {
                      content: seg(
                        `<${spot.part}> outside <${spot.root}>`,
                        t.text,
                      ),
                    },
                    {
                      content: seg(
                        truncateStart(`${clean(spot.file)}:${spot.line}`, 44),
                        t.faint,
                      ),
                      width: Math.min(46, Math.floor(page.w / 2)),
                      align: 'right',
                    },
                  ]),
                ),
                ...(result.crashes.length > [8, 6, 3, 2][squeeze]
                  ? [
                      [
                        seg(
                          `and ${result.crashes.length - [8, 6, 3, 2][squeeze]} more`,
                          t.faint,
                        ),
                      ] as Line,
                    ]
                  : []),
              ],
            }),
            [],
          ]
        : []),
      ...(groups.length
        ? panel(page, {
            title: `Look at these by eye (${groups.reduce((n, g) => n + g.places.length, 0)})`,
            ms,
            at: 900,
            rows: lookRows(page, groups, [8, 6, 3, 1][squeeze]),
          })
        : []),
      ...bottom(page, shell, hints, ms),
    ]
  }
  return roomiest(build, frame, 4)
}

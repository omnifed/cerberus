/**
 * The first screen: the splash, the preflight checks and the transform
 * checklist with what each transform would change.
 */
import { splashFrame } from '../art/splash'
import { mix } from '../color'
import { lineWidth, row, seg, space, type Line } from '../line'
import { clamp, easeOut } from '../math'
import type { Frame, Preflight, Scan, SelectModel } from '../model'
import {
  blank,
  dotBar,
  dotRule,
  header,
  indent,
  keys,
  pageOf,
  panel,
  plural,
  reveal,
  spinner,
  t,
  type Page,
} from '../widgets'

/** The page builds in under the splash. */
export const UI_AT = 1900
/** How long a key pressed during the scan keeps its "not yet" answer. */
export const NUDGE_MS = 1400
/** When the transform rows (or the sealed gate in their place) build in. */
const ROWS_AT = UI_AT + 1250
/** Windows this tall get the dog; shorter ones the compact splash. */
export const FULL_SPLASH_ROWS = 60
/** Windows shorter than this get no splash, only the header. */
export const COMPACT_SPLASH_ROWS = 40

export type SplashKind = 'full' | 'compact' | 'none'

export const splashKind = (rows: number): SplashKind =>
  rows >= FULL_SPLASH_ROWS
    ? 'full'
    : rows >= COMPACT_SPLASH_ROWS
      ? 'compact'
      : 'none'

function splash(model: SelectModel, frame: Frame, kind: SplashKind): Line[] {
  const { cols, ms } = frame
  const art = splashFrame({
    width: cols,
    ms,
    seed: model.seed,
    snarls: model.snarls,
    logo: kind === 'full',
  })
  const k = clamp((ms - UI_AT) / 500)
  const dot = seg('   ·   ', mix(t.bg, t.rule, k))
  const subtitle: Line = [
    seg('codemod', mix(t.bg, t.muted, k)),
    dot,
    seg('v1.9', mix(t.bg, t.a70, k)),
    seg('  →  ', mix(t.bg, t.faint, k)),
    seg(model.versions.target, mix(t.bg, t.a40, k)),
    dot,
    seg(
      `@cerberus-design/codemod ${model.versions.codemod}`,
      mix(t.bg, t.muted, k),
    ),
  ]
  const left = Math.max(0, Math.floor((cols - lineWidth(subtitle)) / 2))
  return [...art, [space(left), ...subtitle]]
}

type Mark = 'ok' | 'warn' | 'busy'

interface Check {
  mark: Mark
  title: string
  detail: string | Line
}

function gitCheck({ git, dryRun, force }: Preflight): Check {
  const { repository, head, changes } = git
  if (!repository) {
    return {
      mark: dryRun ? 'ok' : 'warn',
      title: 'Not a git repository',
      detail: dryRun
        ? 'dry run: nothing is written'
        : 'no history to undo the changes with',
    }
  }
  const where = head
    ? [head.branch, head.commit].filter(Boolean).join('  ·  ')
    : ''
  if (!changes) return { mark: 'ok', title: 'Git tree is clean', detail: where }
  return {
    mark: dryRun ? 'ok' : 'warn',
    title: `Git tree has ${plural(changes, 'uncommitted change')}`,
    detail: dryRun ? 'dry run: nothing is written' : force ? '--force' : where,
  }
}

function cerberusCheck({ cerberus }: Preflight): Check {
  if (!cerberus) {
    return {
      mark: 'warn',
      title: 'Cerberus React not found',
      detail: 'no package.json lists it',
    }
  }
  const title = `${cerberus.name} ${cerberus.version}`
  const from = cerberus.installed ? 'installed' : 'from package.json'
  switch (cerberus.status) {
    case 'supported':
      return { mark: 'ok', title, detail: from }
    case 'v2':
      return {
        mark: 'ok',
        title,
        detail: 'already v2: a re-run reports what is left',
      }
    case 'older':
      return {
        mark: 'warn',
        title,
        detail: 'the codemod migrates from 1.9: upgrade first',
      }
    default:
      return { mark: 'warn', title, detail: 'unknown version' }
  }
}

const PERCENT_WIDTH = 6

/** A dot bar that fills as the scan reads, then its percentage. */
function scanProgress(progress: number, width: number, ms: number): Line {
  const percent = seg(
    `${Math.floor(clamp(progress) * 100)}%`.padStart(PERCENT_WIDTH - 2),
    t.a40,
  )
  const bar = Math.min(32, width - PERCENT_WIDTH)
  return bar < 6
    ? [percent]
    : [...dotBar(progress, bar, true, ms), space(2), percent]
}

function scanCheck(
  preflight: Preflight,
  scan: Scan | undefined,
  width: number,
  ms: number,
): Check {
  if (!scan) {
    return {
      mark: 'ok',
      title: `${plural(preflight.files, 'file')} to scan`,
      detail: 'the run reads them',
    }
  }
  if (!scan.done) {
    return {
      mark: 'busy',
      title: `Scanning ${plural(preflight.files, 'file')}`,
      detail: scanProgress(scan.progress, width, ms),
    }
  }
  const { result, cerberusFiles } = scan
  const errors = new Set(result.errors.map((e) => e.file)).size
  return {
    mark: errors ? 'warn' : 'ok',
    title: `${plural(result.scanned, 'file')} scanned`,
    detail: [
      `${cerberusFiles.toLocaleString('en-US')} import Cerberus`,
      ...(errors ? [`${plural(errors, 'file')} can't be parsed`] : []),
      `${(scan.ms / 1000).toFixed(1)}s`,
    ].join('  ·  '),
  }
}

const ICON_WIDTH = 4
const TITLE_WIDTH = 36

function preflightRows(page: Page, model: SelectModel, ms: number): Line[] {
  const detailWidth = page.w - ICON_WIDTH - TITLE_WIDTH
  const checks = [
    gitCheck(model.preflight),
    cerberusCheck(model.preflight),
    scanCheck(model.preflight, model.scan, detailWidth, ms),
  ]
  return checks.flatMap((check, i) => {
    const at = UI_AT + 250 + i * 220
    // Each check spins a moment before it lands, even when it is instant
    const settled = ms >= at + 260 && check.mark !== 'busy'
    const icon = !settled
      ? seg(spinner(ms), t.a40)
      : check.mark === 'warn'
        ? seg('!', t.a40, { bold: true })
        : seg('✓', t.a60)
    return reveal(ms, at, [
      indent(
        page,
        row(page.w, [
          { content: icon, width: ICON_WIDTH },
          {
            content: seg(check.title, settled ? t.text : t.sub),
            width: TITLE_WIDTH,
          },
          {
            // A busy check has its own progress to show
            content:
              typeof check.detail !== 'string'
                ? check.detail
                : seg(
                    settled ? check.detail : 'checking…',
                    settled ? t.muted : t.faint,
                  ),
          },
        ]),
      ),
    ])
  })
}

const COUNT_WIDTH = 8

function decisionNote(flags: number | undefined): Line {
  const todo = [
    seg('TODO(cerberus-v2)', t.a40),
    seg(' comment you can search for.', t.muted),
  ]
  if (flags === undefined) {
    return [seg('Places that need a decision get a ', t.muted), ...todo]
  }
  if (flags === 0) return [seg('Nothing needs a decision.', t.muted)]
  return [
    seg(String(flags), t.a50),
    seg(
      ` ${flags === 1 ? 'place needs' : 'places need'} a decision. They get a `,
      t.muted,
    ),
    ...todo,
  ]
}

/** Braille cells by how many dots they light, sparse to dense. */
const MIST = [
  ['⠁', '⠂', '⠄', '⠈', '⠐', '⠠', '⡀', '⢀'],
  ['⠃', '⠆', '⠘', '⠰', '⠉', '⠤', '⡄', '⢂'],
  ['⠇', '⠸', '⠖', '⠲', '⠣', '⠜', '⡆', '⢰'],
  ['⠏', '⠹', '⠼', '⠧', '⡇', '⢸', '⠶', '⠛'],
]

/**
 * One row of the mist that fills the sealed panel. Embers drift through
 * the part already read (left of the scan's front), cold ash through the
 * rest, and the front itself glows.
 */
function mistRow(
  width: number,
  y: number,
  strength: number,
  progress: number,
  ms: number,
): Line {
  const front = clamp(progress) * width
  return Array.from({ length: width }, (_, x) => {
    const wave =
      (Math.sin(x * 0.23 + ms / 650 + y * 0.9) +
        Math.sin(x * 0.071 - ms / 1300 + y * 2.1) +
        Math.sin((x * 0.5 - y * 1.7) * 0.31 + ms / 420)) /
      3
    const edge = clamp(Math.min(x, width - 1 - x) / 8)
    const density = ((wave + 1) / 2) ** 2 * edge * strength
    if (density < 0.12) return space(1)
    const level = Math.min(3, Math.floor((density - 0.12) / 0.16))
    const cells = MIST[level]
    // A cheap hash, so the dots twinkle without a pattern to them
    const tick = Math.floor(ms / 240)
    const hash = Math.imul(x * 374761 + y * 668265 + tick * 2246822, 3266489)
    const char = cells[(hash >>> 13) % cells.length]
    const glow = clamp(1 - Math.abs(x - front) / 3)
    const lit = x < front
    const base = lit
      ? mix(t.a90, t.a60, density)
      : mix(t.rule, t.faint, density * 0.6)
    return seg(char, mix(mix(t.bg, base, 0.35 + density * 0.65), t.a30, glow))
  })
}

/** A line centered in `width` columns. */
const centered = (line: Line, width: number): Line => [
  space(Math.floor((width - lineWidth(line)) / 2)),
  ...line,
]

/**
 * What the panel shows while the scan runs: the transforms stay sealed
 * behind drifting mist, so it is plain that nothing can run yet.
 */
function sealedRows(
  page: Page,
  model: SelectModel,
  progress: number,
  height: number,
  ms: number,
): Line[] {
  const nudged =
    model.nudge !== undefined &&
    ms >= model.nudge &&
    ms - model.nudge < NUDGE_MS
  const breath = (Math.sin(ms / 500) + 1) / 2
  const headline: Line = nudged
    ? [
        seg(spinner(ms), t.a30),
        seg('  Not yet: the gate opens when the scan is done', t.a20, {
          bold: true,
        }),
      ]
    : [
        seg(spinner(ms), t.a50),
        seg(
          '  The gate stays sealed until the scan is done',
          mix(t.sub, t.a40, breath * 0.6),
        ),
      ]
  const detail: Line = [
    seg(
      `The hounds are reading ${plural(model.preflight.files, 'file')} before anything can run.`,
      t.muted,
    ),
  ]
  const top = Math.max(0, Math.floor((height - 2) / 2))
  return Array.from({ length: height }, (_, y) => {
    if (y === top) return centered(headline, page.w)
    if (y === top + 1) return centered(detail, page.w)
    // The mist thins next to the words
    const near = y === top - 1 || y === top + 2
    return mistRow(page.w, y, near ? 0.45 : 1, progress, ms)
  })
}

/** The panel while the scan runs: sealed, no rows to pick, nothing to run. */
function sealedPanel(
  page: Page,
  model: SelectModel,
  progress: number,
  ms: number,
): Line[] {
  const pulse = (Math.sin(ms / 500) + 1) / 2
  const nudge =
    model.nudge !== undefined ? clamp(1 - (ms - model.nudge) / NUDGE_MS) : 0
  // As tall as the checklist it stands in for, so nothing moves when it opens
  const height = model.transforms.length + 4
  return panel(page, {
    title: 'Transforms',
    aside: `sealed · scanning ${Math.floor(clamp(progress) * 100)}%`,
    ms,
    at: UI_AT + 1000,
    flash: Math.max(pulse * 0.25, nudge),
    rows: reveal(ms, ROWS_AT, sealedRows(page, model, progress, height, ms)),
  })
}

function transformsPanel(page: Page, model: SelectModel, ms: number): Line[] {
  const { transforms, selected, cursor, scan, prompt } = model
  if (scan && !scan.done) return sealedPanel(page, model, scan.progress, ms)
  const counts = scan?.done ? scan.result.counts : undefined
  // The caret blinks 530ms on, 530ms off, like a terminal cursor
  const caretOn = prompt && Math.floor(ms / 530) % 2 === 0
  const nameWidth = Math.max(...transforms.map((tr) => tr.name.length)) + 4
  const pending = seg('·', t.faint)

  // Rows build in once the panel shows them: after the scan, if it ran long
  const rowsAt = scan?.done ? Math.max(ROWS_AT, scan.at) : ROWS_AT
  const columns = reveal(ms, rowsAt, [
    row(page.w, [
      { content: '' },
      { content: seg('edits', t.faint), width: COUNT_WIDTH, align: 'right' },
      { content: seg('files', t.faint), width: COUNT_WIDTH, align: 'right' },
    ]),
  ])
  const rows = transforms.flatMap((transform, i) => {
    const active = prompt && i === cursor
    const on = selected[i]
    const [group, name] = transform.name.split('/')
    const count = counts?.[transform.name]
    const line = row(page.w, [
      { content: seg(active && caretOn ? '›' : ' ', t.a50), width: 2 },
      { content: seg(on ? '◆' : '◇', on ? t.a60 : t.faint), width: 2 },
      {
        content: [
          seg(`${group}/`, active ? t.muted : t.faint),
          seg(name, !on ? t.faint : active ? t.a20 : t.text, {
            bold: active && on,
          }),
        ],
        width: nameWidth,
      },
      {
        content: seg(
          transform.summary ?? transform.description,
          !on ? t.faint : active ? t.sub : t.muted,
        ),
      },
      {
        content: count
          ? seg(String(count.edits), on ? (active ? t.a30 : t.a40) : t.faint)
          : pending,
        width: COUNT_WIDTH,
        align: 'right',
      },
      {
        content: count
          ? seg(String(count.files), active ? t.sub : t.faint)
          : pending,
        width: COUNT_WIDTH,
        align: 'right',
      },
    ])
    const at = rowsAt + i * 110
    if (ms < at) return blank()
    return [active ? { line, bg: t.surface } : line]
  })

  const flags = counts
    ? transforms.reduce(
        (sum, tr, i) => sum + (selected[i] ? counts[tr.name].flags : 0),
        0,
      )
    : undefined
  const note = decisionNote(flags)
  const chosen = selected.filter(Boolean).length
  // A scan that kept the panel sealed opens it with a flash
  const opened =
    scan?.done && scan.at > ROWS_AT ? clamp((ms - scan.at) / 700) : 1
  return panel(page, {
    title: 'Transforms',
    cta: true,
    aside: prompt
      ? `${chosen} of ${transforms.length} selected`
      : `running ${chosen} of ${transforms.length}`,
    ms,
    at: UI_AT + 1000,
    flash: 1 - easeOut(opened),
    rows: [
      ...columns,
      [],
      ...rows,
      [],
      ...reveal(ms, rowsAt + 550, [[space(4), ...note]]),
    ],
  })
}

/** The edits the selected transforms would make, once the scan is done. */
export function selectedEdits(model: SelectModel): number | undefined {
  const { scan, transforms, selected } = model
  if (!scan?.done) return undefined
  return transforms.reduce(
    (sum, tr, i) => sum + (selected[i] ? scan.result.counts[tr.name].edits : 0),
    0,
  )
}

/** While the scan runs, every key but quit waits: say so, louder when pressed. */
function lockedKeyLine(model: SelectModel, ms: number): Line {
  const nudge =
    model.nudge !== undefined ? clamp(1 - (ms - model.nudge) / NUDGE_MS) : 0
  return [
    seg('enter', mix(t.faint, t.a30, nudge), { bold: nudge > 0 }),
    seg(' locked until the scan is done', mix(t.faint, t.a50, nudge)),
    space(4),
    ...keys([{ key: 'q', label: 'quit' }]),
  ]
}

function keyLine(model: SelectModel, ms: number): Line {
  if (!model.prompt) return keys([{ key: 'ctrl+c', label: 'stop' }])
  if (!model.scan?.done) return lockedKeyLine(model, ms)
  const edits = selectedEdits(model) as number
  const verb = model.preflight.dryRun ? 'preview' : 'run'
  const enter = model.selected.some(Boolean)
    ? {
        key: 'enter',
        label: `${verb} ${plural(edits, 'change')}`,
        primary: true,
      }
    : { key: 'enter', label: 'select a transform first' }
  return keys([
    enter,
    { key: '↑↓', label: 'move' },
    { key: 'space', label: 'toggle' },
    { key: 'd', label: 'preview diff' },
    { key: 'q', label: 'quit' },
  ])
}

export function selectFrame(model: SelectModel, frame: Frame): Line[] {
  const page = pageOf(frame.cols)
  const { ms } = frame
  const kind = splashKind(frame.rows)
  const top: Line[] =
    kind === 'none'
      ? [header(page, { to: model.versions.target })]
      : splash(model, frame, kind)
  return [
    [],
    ...top,
    ...blank(2),
    dotRule(page, 'Preflight', clamp((ms - UI_AT) / 600)),
    [],
    ...preflightRows(page, model, ms),
    ...blank(2),
    ...transformsPanel(page, model, ms),
    [],
    ...reveal(ms, UI_AT + 2000, [indent(page, keyLine(model, ms))]),
  ]
}

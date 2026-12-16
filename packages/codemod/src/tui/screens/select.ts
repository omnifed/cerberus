/**
 * The first screen: the splash, the preflight checks and the transform
 * checklist with what each transform would change.
 */
import { splashFrame } from '../art/splash'
import { mix } from '../color'
import { lineWidth, row, seg, space, type Line } from '../line'
import { clamp } from '../math'
import type { Frame, Preflight, Scan, SelectModel } from '../model'
import {
  blank,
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
  detail: string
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

function scanCheck(preflight: Preflight, scan: Scan | undefined): Check {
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
      detail: `checking…  ${Math.floor(scan.progress * 100)}%`,
    }
  }
  const { result, cerberusFiles, ms } = scan
  const errors = new Set(result.errors.map((e) => e.file)).size
  return {
    mark: errors ? 'warn' : 'ok',
    title: `${plural(result.scanned, 'file')} scanned`,
    detail: [
      `${cerberusFiles.toLocaleString('en-US')} import Cerberus`,
      ...(errors ? [`${plural(errors, 'file')} can't be parsed`] : []),
      `${(ms / 1000).toFixed(1)}s`,
    ].join('  ·  '),
  }
}

function preflightRows(page: Page, model: SelectModel, ms: number): Line[] {
  const checks = [
    gitCheck(model.preflight),
    cerberusCheck(model.preflight),
    scanCheck(model.preflight, model.scan),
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
          { content: icon, width: 4 },
          { content: seg(check.title, settled ? t.text : t.sub), width: 36 },
          {
            // A busy check has its own progress to show
            content: seg(
              settled || check.mark === 'busy' ? check.detail : 'checking…',
              settled ? t.muted : t.faint,
            ),
          },
        ]),
      ),
    ])
  })
}

const COUNT_WIDTH = 8

function decisionNote(flags: number | undefined, scanning: boolean): Line {
  const todo = [
    seg('TODO(cerberus-v2)', t.a40),
    seg(' comment you can search for.', t.muted),
  ]
  if (flags === undefined) {
    return scanning
      ? [seg('Looking for places that need a decision…', t.muted)]
      : [seg('Places that need a decision get a ', t.muted), ...todo]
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

function transformsPanel(page: Page, model: SelectModel, ms: number): Line[] {
  const { transforms, selected, cursor, scan, prompt } = model
  const counts = scan?.done ? scan.result.counts : undefined
  // The caret blinks 530ms on, 530ms off, like a terminal cursor
  const caretOn = prompt && Math.floor(ms / 530) % 2 === 0
  const nameWidth = Math.max(...transforms.map((tr) => tr.name.length)) + 4
  const pending = seg(scan && !scan.done ? spinner(ms) : '·', t.faint)

  const columns = reveal(ms, UI_AT + 1250, [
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
    const at = UI_AT + 1250 + i * 110
    if (ms < at) return blank()
    return [active ? { line, bg: t.surface } : line]
  })

  const flags = counts
    ? transforms.reduce(
        (sum, tr, i) => sum + (selected[i] ? counts[tr.name].flags : 0),
        0,
      )
    : undefined
  const note = decisionNote(flags, Boolean(scan))
  const chosen = selected.filter(Boolean).length
  return panel(page, {
    title: 'Transforms',
    cta: true,
    aside: prompt
      ? `${chosen} of ${transforms.length} selected`
      : `running ${chosen} of ${transforms.length}`,
    ms,
    at: UI_AT + 1000,
    rows: [
      ...columns,
      [],
      ...rows,
      [],
      ...reveal(ms, UI_AT + 1800, [[space(4), ...note]]),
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

function keyLine(model: SelectModel): Line {
  if (!model.prompt) return keys([{ key: 'ctrl+c', label: 'stop' }])
  const edits = selectedEdits(model)
  const verb = model.preflight.dryRun ? 'preview' : 'run'
  const enter =
    edits === undefined
      ? { key: 'enter', label: `${verb} once the scan is done` }
      : model.selected.some(Boolean)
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
    ...(model.scan?.done ? [{ key: 'd', label: 'preview diff' }] : []),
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
    ...reveal(ms, UI_AT + 2000, [indent(page, keyLine(model))]),
  ]
}

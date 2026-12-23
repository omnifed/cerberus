/**
 * The screens as pure functions of a model and a frame: the cases the
 * end-to-end app tests don't reach.
 */
import { TRANSFORM_GROUPS, type Flag } from '@cerberus-design/codemod'
import {
  lineWidth,
  COMPACT_SPLASH_ROWS,
  FULL_SPLASH_ROWS,
  NOTICE_MS,
  NUDGE_MS,
  UI_AT,
  clampScroll,
  diffFrame,
  diffPageSize,
  fitHeight,
  plain,
  runFrame,
  seg,
  selectFrame,
  shownPaths,
  splashKind,
  stepCommands,
  summaryFrame,
  type Preflight,
  type RunModel,
  type SelectModel,
  type SummaryModel,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'

const transforms = TRANSFORM_GROUPS.v2
const versions = { codemod: '2.0.0', target: 'v2.0' }
const text = (lines: ReturnType<typeof selectFrame>) =>
  lines.map(plain).join('\n')
const LATE = 60_000
const counts = (edits: Record<string, number> = {}) =>
  Object.fromEntries(
    transforms.map((tr) => [
      tr.name,
      { files: edits[tr.name] ? 1 : 0, edits: edits[tr.name] ?? 0, flags: 0 },
    ]),
  )

describe('fitHeight', () => {
  const lines = (...rows: string[]) => rows.map((r) => [seg(r)])
  const rows = (out: ReturnType<typeof fitHeight>) => out.map(plain)

  test('drops doubled blank lines first, then single ones, then from the top', () => {
    const page = lines('a', '', '', 'b', '', 'c')
    expect(rows(fitHeight(page, 6))).toEqual(['a', '', '', 'b', '', 'c'])
    expect(rows(fitHeight(page, 5))).toEqual(['a', '', 'b', '', 'c'])
    expect(rows(fitHeight(page, 4))).toEqual(['a', '', 'b', 'c'])
    expect(rows(fitHeight(page, 3))).toEqual(['a', 'b', 'c'])
    expect(rows(fitHeight(page, 2))).toEqual(['b', 'c'])
    expect(rows(fitHeight(page, 0))).toEqual([])
  })
})

describe('shownPaths', () => {
  test('relative paths read as relative', () => {
    expect(shownPaths(['.'])).toBe('./')
    expect(shownPaths(['src', 'app'])).toBe('./src ./app')
    expect(shownPaths(['./src', '../lib', '/abs', 'C:\\code'])).toBe(
      './src ../lib /abs C:\\code',
    )
  })
})

describe('splashKind', () => {
  test('by window height', () => {
    expect(splashKind(FULL_SPLASH_ROWS)).toBe('full')
    expect(splashKind(FULL_SPLASH_ROWS - 1)).toBe('compact')
    expect(splashKind(COMPACT_SPLASH_ROWS)).toBe('compact')
    expect(splashKind(COMPACT_SPLASH_ROWS - 1)).toBe('none')
  })
})

describe('the checklist', () => {
  const preflight = (overrides: Partial<Preflight> = {}): Preflight => ({
    git: {
      repository: true,
      head: { branch: 'main', commit: null },
      changes: 0,
    },
    cerberus: {
      name: '@cerberus-design/react',
      version: '1.9.0',
      installed: true,
      status: 'supported',
    },
    files: 12,
    dryRun: false,
    force: false,
    ...overrides,
  })
  const model = (overrides: Partial<SelectModel> = {}): SelectModel => ({
    versions,
    preflight: preflight(),
    transforms,
    selected: transforms.map(() => true),
    cursor: 0,
    prompt: true,
    seed: 1,
    snarls: [],
    ...overrides,
  })
  const frame = (m: SelectModel, ms = LATE) =>
    text(selectFrame(m, { cols: 120, rows: 30, ms }))

  test('Cerberus statuses', () => {
    const withCerberus = (cerberus: Preflight['cerberus']) =>
      frame(model({ preflight: preflight({ cerberus }) }))
    expect(withCerberus(null)).toContain('Cerberus React not found')
    expect(withCerberus(null)).toContain('no package.json lists it')
    expect(
      withCerberus({
        name: '@cerberus/react',
        version: '2.0.1',
        installed: false,
        status: 'v2',
      }),
    ).toContain('already v2: a re-run reports what is left')
    expect(
      withCerberus({
        name: '@cerberus/react',
        version: 'latest',
        installed: false,
        status: 'unknown',
      }),
    ).toContain('unknown version')
  })

  test('git: an unborn branch, a dirty tree with --force', () => {
    expect(frame(model())).toMatch(/Git tree is clean +main *$/m)
    const forced = frame(
      model({
        preflight: preflight({
          force: true,
          git: { repository: true, head: null, changes: 2 },
        }),
      }),
    )
    expect(forced).toMatch(/Git tree has 2 uncommitted changes +--force/)
  })

  test('while the scan runs, and when files fail to parse', () => {
    const scanning = frame(model({ scan: { done: false, progress: 0.42 } }))
    expect(scanning).toContain('Scanning 12 files')
    // A dot bar fills as the scan reads, then its percentage
    expect(scanning).toMatch(/Scanning 12 files +⠶+.⠒+ +42%/)
    // The checklist is sealed: no rows to pick, nothing to run
    expect(scanning).toContain('sealed · scanning 42%')
    expect(scanning).toContain('The gate stays sealed until the scan is done')
    expect(scanning).toContain('reading 12 files before anything can run')
    expect(scanning).not.toContain('v2/imports')
    expect(scanning).not.toContain('edits')
    expect(scanning).toContain('enter locked until the scan is done')
    expect(scanning).not.toContain('space toggle')

    const result = {
      scanned: 12,
      changed: [],
      edits: [],
      flags: [],
      errors: [
        { file: 'a.tsx', transform: 'v2/imports', message: 'x' },
        { file: 'a.tsx', transform: 'v2/props', message: 'x' },
      ],
      counts: counts(),
    }
    const parsed = frame(
      model({
        scan: { done: true, result, cerberusFiles: 3, ms: 1200, at: 0 },
      }),
    )
    expect(parsed).toContain("1 file can't be parsed")
    expect(parsed).toContain('Nothing needs a decision')
  })

  test('a key pressed during the scan gets an answer for a moment', () => {
    const nudged = model({ scan: { done: false, progress: 0.5 }, nudge: LATE })
    expect(frame(nudged, LATE + 200)).toContain(
      'Not yet: the gate opens when the scan is done',
    )
    expect(frame(nudged, LATE + NUDGE_MS)).toContain(
      'The gate stays sealed until the scan is done',
    )
  })

  test('a narrow window shows the scan as a percentage alone', () => {
    const narrow = text(
      selectFrame(model({ scan: { done: false, progress: 0.07 } }), {
        cols: 50,
        rows: 30,
        ms: LATE,
      }),
    )
    expect(narrow).toMatch(/Scanning 12 files +7%/)
  })

  test('a long scan opens the sealed panel row by row', () => {
    const result = {
      scanned: 12,
      changed: [],
      edits: [],
      flags: [],
      errors: [],
      counts: counts({ 'v2/imports': 2 }),
    }
    const opened = model({
      scan: { done: true, result, cerberusFiles: 3, ms: 9000, at: LATE },
    })
    const opening = frame(opened, LATE + 120)
    expect(opening).toContain('v2/imports')
    expect(opening).not.toContain('v2/props')
    expect(opening).not.toContain('sealed')
    const open = frame(opened, LATE + 2000)
    expect(open).toContain('v2/props')
    expect(open).toContain('Nothing needs a decision')
  })

  test('before the panel draws in, only the splash and preflight show', () => {
    const early = frame(model(), UI_AT)
    expect(early).not.toContain('TRANSFORMS')
  })
})

describe('the run', () => {
  const run = (overrides: Partial<RunModel> = {}): RunModel => ({
    versions,
    paths: ['src'],
    dryRun: false,
    files: 4,
    bars: transforms.map((transform) => ({
      transform,
      total: 4,
      minMs: 250,
      samples: [],
    })),
    feed: [],
    stopping: false,
    stopped: false,
    ...overrides,
  })
  const frame = (m: RunModel, ms = 400) =>
    text(runFrame(m, { cols: 120, rows: 40, ms }))

  test('a removal reads as removed, not as an empty arrow', () => {
    const shown = frame(
      run({
        bars: [
          {
            transform: transforms[1],
            total: 1,
            start: 0,
            minMs: 250,
            samples: [[0, 1]],
          },
        ],
        feed: [
          {
            edit: {
              transform: 'v2/config',
              file: 'panda.config.ts',
              line: 3,
              from: 'panda.buildinfo.json include',
              to: '',
            },
            bar: 0,
            at: 0,
            progress: 1,
          },
        ],
      }),
    )
    expect(shown).toMatch(/panda\.buildinfo\.json include +→ +removed/)
    expect(shown).toContain('./src')
  })

  test('stopping, stopped and the dry run', () => {
    expect(frame(run({ stopping: true }))).toContain(
      'Stopping after this file…',
    )
    expect(frame(run({ stopping: true, stopped: true }))).toContain(
      'Stopped. Nothing was written.',
    )
    expect(frame(run({ dryRun: true }))).toContain('PREVIEWING')
  })
})

describe('the summary', () => {
  const flags: Flag[] = Array.from({ length: 12 }, (_, i) => ({
    transform: 'v2/props',
    rule: 'admonition-icon',
    file: `f${i}.tsx`,
    line: 1,
    message: `Decision kind ${i}`,
    url: 'https://example.com/docs#5-types',
    comment: `TODO(cerberus-v2): Decision kind ${i}`,
  }))
  const summary = (overrides: Partial<SummaryModel> = {}): SummaryModel => ({
    versions,
    paths: ['.'],
    dryRun: false,
    transforms,
    result: {
      scanned: 20,
      changed: [
        { file: 'a.tsx', before: '', after: '', transforms: ['v2/props'] },
      ],
      edits: [
        { transform: 'v2/props', file: 'a.tsx', line: 1, from: 'a', to: 'b' },
      ],
      flags,
      errors: Array.from({ length: 5 }, (_, i) => ({
        file: `bad${i}.tsx`,
        transform: 'v2/imports',
        message: 'Unexpected token\nat line 1',
      })),
      counts: counts({ 'v2/props': 1 }),
    },
    runMs: 1500,
    report: { file: 'cerberus-v2-report.json' },
    ...overrides,
  })
  const frame = (m: SummaryModel, rows: number, ms = LATE) =>
    summaryFrame(m, { cols: 120, rows, ms })

  test('a tall window lists seven kinds and says how many more', () => {
    const tall = text(frame(summary({ dryRun: true }), 120))
    expect(tall).toContain('Decision kind 6')
    expect(tall).not.toContain('Decision kind 7')
    expect(tall).toContain('and 5 more kinds: see the report')
    expect(tall).toContain('COULD NOT TRANSFORM')
    expect(tall).toContain('Unexpected token at line 1')
    expect(tall).toContain('5 errors')
  })

  test('a short window keeps a few kinds and loses spacing first', () => {
    const short = frame(summary({ dryRun: true }), 50)
    expect(short.length).toBeLessThanOrEqual(50)
    expect(text(short)).toContain('Decision kind 0')
  })

  test('a window too short for any layout returns the tightest one', () => {
    const tiny = frame(summary({ dryRun: true }), 10)
    expect(tiny.length).toBeGreaterThan(10)
    expect(text(tiny)).toContain('NEXT STEPS')
    // Always at least one kind, never only "and N more"
    expect(text(tiny)).toContain('Decision kind 0')
    expect(text(tiny)).toContain('and 11 more kinds')
  })

  // #2945: the settings to add come before the command that needs them
  test('a step prints its snippet above its command', () => {
    const react = (major: number) => ({
      name: '@cerberus-design/react',
      field: 'dependencies' as const,
      spec: `^${major}`,
      resolved: `^${major}`,
      package: '@cerberus-design/react',
      version: `^${major}`,
      installed: `${major}.0.0`,
      major,
      cerberus: 'react' as const,
    })
    const panda = (major: number) => ({
      ...react(major),
      name: '@pandacss/dev',
      field: 'devDependencies' as const,
      package: '@pandacss/dev',
      cerberus: null,
    })
    const project = (major: number) => ({
      packageManager: 'pnpm' as const,
      catalogs: null,
      dependencies: [react(major), panda(major)],
    })
    const m = summary({ dryRun: true })
    m.result = { ...m.result, flags: [], errors: [], project: project(1) }
    const shown = text(frame(m, 120))
    const snippet = shown.indexOf("'@parcel/watcher': true")
    const command = shown.indexOf('$ pnpm add @cerberus-design/react@^')
    expect(snippet).toBeGreaterThan(-1)
    expect(command).toBeGreaterThan(snippet)
    // The copied commands: a second run on v2 has no install command left
    expect(stepCommands(false, project(1), 0)[0]).toStartWith('pnpm add')
    expect(stepCommands(false, project(2), 0)).toEqual([
      'npx panda codegen --clean',
      'npx tsc --noEmit',
    ])
  })

  test('a run with no decisions says so', () => {
    const clean = summary({ dryRun: true })
    clean.result = { ...clean.result, flags: [], errors: [] }
    const shown = text(frame(clean, 120))
    expect(shown).toContain('Nothing needs a decision.')
    expect(shown).toContain('0 TODOs')
    expect(shown).not.toContain('COULD NOT TRANSFORM')
  })

  test('a dry run says which parts will crash, in every size', () => {
    const m = summary({ dryRun: true })
    const rootless = Array.from({ length: 9 }, (_, i) => ({
      file: `src/hint-${i}.tsx`,
      line: 4,
      part: 'Field.HelperText',
      root: 'Field',
      verdict: 'crash' as const,
      v1: false,
      from: ['app/page.tsx:3'],
      why: '',
    }))
    m.result = { ...m.result, errors: [], rootless }
    for (const rows of [120, 40, 24]) {
      expect(text(frame(m, rows))).toContain('WILL CRASH')
    }
    expect(text(frame(m, 120))).toContain(
      '<Field.HelperText> outside <Field>  src/hint-0.tsx:4',
    )
    m.result = { ...m.result, rootless: [{ ...rootless[0], verdict: 'look' }] }
    expect(text(frame(m, 120))).not.toContain('WILL CRASH')
  })

  test('notices fade, report errors show', () => {
    const notice = { text: 'Copied 3 commands', at: LATE - 100 }
    expect(text(frame(summary({ notice }), 120))).toContain('Copied 3 commands')
    expect(
      text(frame(summary({ notice }), 120, LATE - 100 + NOTICE_MS)),
    ).not.toContain('Copied 3 commands')
    const failed = text(
      frame(summary({ report: { error: 'EACCES: denied' } }), 120),
    )
    expect(failed).toContain('Could not write the report: EACCES: denied')
    expect(failed).not.toContain('open report')
  })
})

describe('the summary, with work left', () => {
  const flags: Flag[] = Array.from({ length: 6 }, (_, i) => ({
    transform: 'v2/props',
    rule: 'admonition-icon',
    file: `f${i}.tsx`,
    line: 1,
    message: `Message ${i}`,
    url: 'https://example.com/docs#7-prop-and-variant-changes',
    comment: 'TODO(cerberus-v2): x',
  }))
  const summary = (overrides: Partial<SummaryModel> = {}): SummaryModel => ({
    versions,
    paths: ['.'],
    dryRun: false,
    transforms,
    result: {
      scanned: 20,
      changed: [
        { file: 'a.tsx', before: '', after: '', transforms: ['v2/props'] },
      ],
      edits: [
        { transform: 'v2/props', file: 'a.tsx', line: 1, from: 'a', to: 'b' },
      ],
      flags,
      errors: [],
      counts: counts({ 'v2/props': 1 }),
    },
    runMs: 1500,
    report: { file: 'cerberus-v2-report.json' },
    agent: 'claude',
    outlook: { automatic: 3, guided: 2, choices: 1, choicePlaces: 4 },
    ...overrides,
  })
  const frame = (m: SummaryModel, cols = 120, rows = 70) =>
    summaryFrame(m, { cols, rows, ms: LATE })

  test('offers two ways to finish, Claude Code recommended', () => {
    const shown = text(frame(summary()))
    expect(shown).toContain('LEFT TO SETTLE   6 TODOs')
    expect(shown).toMatch(/fixed for you .*need an edit .*choice/)
    expect(shown).toContain('about looks, in 4 places')
    expect(shown).toContain('N E X T   S T E P S')
    expect(shown).toContain('Finish with Claude Code')
    expect(shown).toContain('Finish by hand')
    expect(shown).toContain('enter start')
    expect(shown).not.toContain('NEEDS A DECISION')
    // The badge is in the edge of Claude's card, whichever card is picked
    for (const cursor of [0, 1] as const) {
      const top = text(frame(summary({ cursor })))
        .split('\n')
        .find((line) => line.includes('★ RECOMMENDED'))
      const [left, right] = (top ?? '').trim().split(/(?<=╮)\s+/)
      expect(left).toContain('RECOMMENDED')
      expect(left.length).toBe(right.length)
    }
  })

  test('only the breakdown is a bar: what is left is counted', () => {
    const bars = text(frame(summary()))
      .split('\n')
      .filter((line) => /⠶{8}|⠒{8}/.test(line))
    expect(bars).toHaveLength(1)
  })

  test('every window size keeps the cards and the keys', () => {
    for (const cols of [60, 80, 100, 160]) {
      for (const rows of [30, 40, 46, 60]) {
        const lines = frame(summary(), cols, rows)
        for (const line of lines) {
          expect(lineWidth(line)).toBeLessThanOrEqual(cols)
        }
        if (cols >= 80) expect(lines.length).toBeLessThanOrEqual(rows)
        expect(text(lines)).toContain('Finish by hand')
        expect(text(lines)).toContain('enter start')
      }
    }
  })

  test('the highlight moves between them', () => {
    const marked = (cursor: 0 | 1) =>
      text(frame(summary({ cursor })))
        .split('\n')
        .find((line) => line.includes('Finish by hand')) ?? ''
    expect(marked(0).indexOf('›')).toBeLessThan(marked(0).indexOf('Finish by'))
    expect(marked(1)).toMatch(/› +Finish by hand/)
  })

  test('without Claude Code, the agent card is for any agent', () => {
    const shown = text(frame(summary({ agent: null })))
    expect(shown).toContain('Finish by hand')
    expect(shown).not.toContain('Opens Claude Code')
    expect(shown).not.toContain('RECOMMENDED')
  })

  test('says where --skill put the skill, or why not', () => {
    expect(
      text(
        frame(
          summary({
            skill: { dirs: ['.claude/skills/cerberus-v2-migration'] },
          }),
        ),
      ),
    ).toContain('Added the migration skill to .claude/skills')
    expect(text(frame(summary({ skill: { error: 'EACCES' } })))).toContain(
      'Could not add the skill: EACCES',
    )
  })

  test('fits an 80x24 terminal, cards and keys included', () => {
    const lines = frame(summary(), 80, 24)
    expect(lines.length).toBeLessThanOrEqual(24)
    for (const line of lines) expect(lineWidth(line)).toBeLessThanOrEqual(80)
    expect(text(lines)).toContain('Finish by hand')
    expect(text(lines)).toContain('enter start')
  })

  test('a dry run or an unwritten run has nothing to finish', () => {
    for (const shown of [
      text(frame(summary({ dryRun: true }))),
      text(
        frame(summary({ result: { ...summary().result, unwritten: true } })),
      ),
    ]) {
      expect(shown).not.toContain('Finish by hand')
      expect(shown).toContain('NEEDS A DECISION')
      expect(shown).toContain('NEXT STEPS')
    }
  })
})

describe('the diff viewer', () => {
  test('pages and clamps', () => {
    expect(diffPageSize(10)).toBe(4)
    expect(diffPageSize(4)).toBe(3)
    expect(clampScroll(-5, 100, 20)).toBe(0)
    expect(clampScroll(500, 100, 20)).toBe(100 - diffPageSize(20))
    expect(clampScroll(3, 2, 20)).toBe(0)
    const lines = [
      '--- a/x',
      '+++ b/x',
      '@@ -1 +1 @@',
      '-\told',
      '+new',
      ' same\u0007',
    ]
    const shown = text(
      diffFrame(
        { target: 'v2.0', title: 'changed', lines, scroll: 0 },
        { cols: 80, rows: 20, ms: 0 },
      ),
    )
    expect(shown).toContain('-  old')
    expect(shown).toContain(' same')
    expect(shown).toContain('1–6 of 6')
  })
})

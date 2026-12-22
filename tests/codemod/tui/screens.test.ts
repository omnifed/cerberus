/**
 * The screens as pure functions of a model and a frame: the cases the
 * end-to-end app tests don't reach.
 */
import { TRANSFORM_GROUPS, type Flag } from '@cerberus-design/codemod'
import {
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
    const tall = text(frame(summary({ manual: true }), 120))
    expect(tall).toContain('Decision kind 6')
    expect(tall).not.toContain('Decision kind 7')
    expect(tall).toContain('and 5 more kinds: see the report')
    expect(tall).toContain('COULD NOT TRANSFORM')
    expect(tall).toContain('Unexpected token at line 1')
    expect(tall).toContain('5 errors')
  })

  test('a short window keeps a few kinds and loses spacing first', () => {
    const short = frame(summary({ manual: true }), 50)
    expect(short.length).toBeLessThanOrEqual(50)
    expect(text(short)).toContain('Decision kind 0')
  })

  test('a window too short for any layout returns the tightest one', () => {
    const tiny = frame(summary({ manual: true }), 10)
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
    const m = summary({ manual: true })
    m.result = { ...m.result, flags: [], errors: [], project: project(1) }
    const shown = text(frame(m, 120))
    const snippet = shown.indexOf("'@parcel/watcher': true")
    const command = shown.indexOf('$ pnpm add @cerberus-design/react@^2')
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
    const clean = summary({ manual: true })
    clean.result = { ...clean.result, flags: [], errors: [] }
    const shown = text(frame(clean, 120))
    expect(shown).toContain('Nothing needs a decision.')
    expect(shown).toContain('0 TODOs')
    expect(shown).not.toContain('COULD NOT TRANSFORM')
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

describe('the summary, agent first', () => {
  const flag = (rule: string, i: number): Flag => ({
    transform: 'v2/props',
    rule,
    file: `f${i}.tsx`,
    line: 1,
    message: `Message ${rule}`,
    url: 'https://example.com/docs#7-prop-and-variant-changes',
    comment: `TODO(cerberus-v2): ${rule}`,
  })
  const flags = [
    ...Array.from({ length: 3 }, (_, i) => flag('tag-gradient-usage', i)),
    flag('field-part-child', 3),
    flag('admonition-icon', 4),
    flag('unknown', 5),
  ]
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
    ...overrides,
  })
  const frame = (m: SummaryModel, rows = 120) =>
    text(summaryFrame(m, { cols: 120, rows, ms: LATE }))

  test('leads with the skill and the prompt, and lists only what a person does', () => {
    const shown = frame(summary())
    expect(shown).toContain('LET YOUR AGENT FINISH')
    // ask flags stay with the person; check and fix flags go to the agent
    expect(shown).toContain('3 of 6 TODOs')
    expect(shown).toContain('Press enter and the codemod will:')
    expect(shown).toContain(
      'Upgrade Cerberus and Panda with npm, then run panda codegen',
    )
    expect(shown).toContain('Add the migration skill for your agent')
    expect(shown).toContain('Print the prompt for your agent')
    expect(shown).toContain('"Finish the Cerberus v2 migration"')
    expect(shown).toContain('ONLY YOU')
    expect(shown).toMatch(/3 {2}Choose: A gradient Tag/)
    expect(shown).toMatch(/1 {2}Check by eye/)
    expect(shown).toContain('enter let the agent finish')
    expect(shown).toContain('s only add skill')
    expect(shown).toContain('m by hand')
    // Enter does the install: there's nothing to approve by hand
    expect(shown).not.toContain('Approve the package install')
    expect(shown).not.toContain('NEEDS A DECISION')
    expect(shown).not.toContain('NEXT STEPS')
  })

  test('once the skill is added, it says where', () => {
    const shown = frame(
      summary({
        skill: { dirs: ['.claude/skills/cerberus-v2-migration'] },
      }),
    )
    expect(shown).toContain('Use the migration skill in .claude/skills')
    expect(shown).not.toContain('s only add skill')
    expect(frame(summary({ skill: { error: 'EACCES' } }))).toContain(
      'Could not add it: EACCES',
    )
  })

  test('with Claude Code installed, enter opens it', () => {
    const shown = frame(summary({ agent: 'claude' }))
    expect(shown).toContain(
      'Open Claude Code with "Finish the Cerberus v2 migration"',
    )
    expect(shown).not.toContain('Print the prompt')
  })

  test('the steps by hand have no enter hand-off', () => {
    const shown = frame(summary({ manual: true }))
    expect(shown).not.toContain('enter let the agent finish')
    expect(shown).toContain('m agent')
  })

  test('a dry run or an unwritten run keeps the steps by hand', () => {
    for (const shown of [
      frame(summary({ dryRun: true })),
      frame(
        summary({
          result: { ...summary().result, unwritten: true },
        }),
      ),
    ]) {
      expect(shown).not.toContain('LET YOUR AGENT FINISH')
      expect(shown).toContain('NEEDS A DECISION')
      expect(shown).toMatch(/NEXT STEPS(?! BY HAND)/)
      expect(shown).not.toContain('m by hand')
    }
  })

  test('the copied commands leave out the skill', () => {
    expect(stepCommands(false).some((c) => c.includes(' skill'))).toBe(false)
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

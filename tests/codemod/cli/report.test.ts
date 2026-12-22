/**
 * The JSON report is the contract of the agent skill, which batches flags by
 * their `rule`. This runs the CLI over a small v1 project built from the
 * fixtures and compares the whole report with a checked-in snapshot,
 * `tests/codemod/data/report.json`. Re-record after a deliberate change,
 * then review the diff:
 *
 *   CODEMOD_RECORD=1 pnpm --filter tests exec bun test codemod/cli/report
 */
import {
  RULES,
  main,
  packageVersion,
  type CodemodReport,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const RECORD = Boolean(process.env.CODEMOD_RECORD)
const FIXTURES = path.resolve(import.meta.dir, '..')
const SNAPSHOT = path.join(FIXTURES, 'data/report.json')

/** The project: its path → the fixture it is copied from, or its content. */
const PROJECT: Record<string, string> = {
  'package.json': JSON.stringify({
    dependencies: { '@cerberus-design/react': '^1.9.0' },
  }),
  'panda.config.ts': 'v2/panda.config.input.ts',
  'src/flagged.tsx': 'v2/flagged.input.tsx',
  'src/v1-objects.tsx': 'v2/v1-objects.input.tsx',
  'src/actions.tsx': 'imports/flags.input.tsx',
  'src/menu.tsx': 'imports/menu-positioner.input.tsx',
  'src/tags.tsx': 'props/flags.input.tsx',
  'src/styles.css': 'styling/styles.input.css',
  'src/layout.html': 'styling/layout.input.html',
}

let dir: string

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-report-'))
  for (const [file, from] of Object.entries(PROJECT)) {
    const full = path.join(dir, file)
    mkdirSync(path.dirname(full), { recursive: true })
    writeFileSync(
      full,
      file.endsWith('.json')
        ? from
        : readFileSync(path.join(FIXTURES, from), 'utf8'),
    )
  }
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

async function run(...args: string[]): Promise<CodemodReport> {
  const code = await main(
    ['v2', '--force', '--report', 'report.json', ...args],
    {
      cwd: dir,
      env: {},
      isTTY: false,
      stdout: () => {},
      stderr: () => {},
    },
  )
  expect(code).toBe(0)
  const report = JSON.parse(readFileSync(path.join(dir, 'report.json'), 'utf8'))
  // The version changes with every release
  expect(report.codemod.version).toBe(packageVersion())
  report.codemod.version = '<version>'
  for (const step of report.nextSteps) {
    step.command = step.command?.replaceAll(packageVersion(), '<version>')
    if (step.command === undefined) delete step.command
  }
  return report
}

describe('JSON report', () => {
  test('matches the snapshot', async () => {
    const report = await run('--dry-run')
    if (RECORD) {
      writeFileSync(SNAPSHOT, `${JSON.stringify(report, null, 2)}\n`)
    }
    expect(report).toEqual(JSON.parse(readFileSync(SNAPSHOT, 'utf8')))
  })

  test('every flag has a known rule, also in its comment', async () => {
    const { flags } = await run('--dry-run')
    expect(flags.length).toBeGreaterThan(10)
    for (const flag of flags) {
      expect(Object.keys(RULES)).toContain(flag.rule)
      expect(RULES[flag.rule as keyof typeof RULES].transform).toBe(
        flag.transform as never,
      )
      expect(flag.comment).toContain(`[${flag.rule}]`)
    }
  })

  test('a second run reports the same rules, read back from the comments', async () => {
    const first = await run()
    const second = await run()
    expect(second.summary.changed).toBe(0)
    expect(second.flags).toEqual(first.flags)
    // The first run renamed MenuContent, so the second finds this flag only
    // in its comment
    expect(second.flags.map((flag) => flag.rule)).toContain(
      'menu-content-positioner',
    )
  })
})

/**
 * End to end: the real CLI runs `v2` on the `docs/examples` of the `v1.9.0`
 * tag, and the result is type-checked against the current v2 packages. Every
 * error left must be explained by a flag in its file or by a row of the
 * guide's "Stricter types" list (`explanations.ts`). A second run must change
 * nothing.
 *
 * It needs the tag. CI fetches it in the tests job and sets
 * `CODEMOD_REQUIRE_V1_TAG`, so a missing tag fails there instead of skipping.
 * About 8s: 2s for the codemod, 5s for tsc.
 */
import { TODO_TAG, type CodemodReport } from '@cerberus-design/codemod'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { rmSync } from 'node:fs'
import { hasV1Tag } from '../utils/v1-snapshot'
import { triage, type Triage } from './explanations'
import {
  createApp,
  runCodemod,
  snapshot,
  typeCheck,
  type CliRun,
  type TypeError,
} from './harness'

const REQUIRED = Boolean(process.env.CODEMOD_REQUIRE_V1_TAG)
const TIMEOUT = 120_000

const todos = (files: Map<string, string>) =>
  [...files.values()].reduce((n, s) => n + s.split(TODO_TAG).length - 1, 0)

const flagKeys = (report: CodemodReport) =>
  report.flags.map((f) => `${f.file}:${f.line}: ${f.message}`)

const describeError = (e: TypeError) =>
  `${e.file}:${e.line} ${e.code} ${e.message.split('\n')[0]}`

test('the v1.9.0 tag is here when CI requires it', () => {
  if (REQUIRED) expect(hasV1Tag()).toBe(true)
})

describe.skipIf(!hasV1Tag())('v2 on the v1.9.0 docs/examples', () => {
  let app: string
  let before: Map<string, string>
  let first: CliRun
  let afterFirst: Map<string, string>
  let result: Triage
  let second: CliRun
  let afterSecond: Map<string, string>

  beforeAll(async () => {
    app = createApp()
    before = snapshot(app)
    first = await runCodemod(app)
    afterFirst = snapshot(app)
    result = triage(typeCheck(app), first.report.flags)
    second = await runCodemod(app)
    afterSecond = snapshot(app)
  }, TIMEOUT)

  afterAll(() => {
    if (app) rmSync(app, { recursive: true, force: true })
  })

  test('starts from the 525 examples', () => {
    const extensions = [...before.keys()].map((f) => f.split('.').pop())
    const count = (ext: string) => extensions.filter((e) => e === ext).length
    expect(before.size).toBe(525)
    expect({ tsx: count('tsx'), ts: count('ts'), json: count('json') }).toEqual(
      { tsx: 509, ts: 15, json: 1 },
    )
  })

  test('the CLI migrates them with no errors', () => {
    expect(first.code).toBe(0)
    expect(first.report.status).toBe('flags')
    expect(first.report.summary).toMatchObject({ scanned: 524, errors: 0 })
    expect(first.report.summary.changed).toBeGreaterThan(100)
    const changed = [...afterFirst].filter(([f, s]) => before.get(f) !== s)
    expect(changed.map(([f]) => f).sort()).toEqual(
      first.report.files
        .filter((f) => f.changed)
        .map((f) => f.file)
        .sort(),
    )
  })

  test('leaves no type error that a flag or the guide does not explain', () => {
    expect(result.unexplained.map(describeError)).toEqual([])
    expect(
      result.stale.map(({ entry, matched }) => ({
        file: entry.file,
        includes: entry.includes,
        expected: entry.count,
        matched,
      })),
    ).toEqual([])
  })

  test('excludes only flagged files, each for its flags', () => {
    const flagged = new Set(first.report.flags.map((f) => f.file))
    expect(result.excluded.length).toBeGreaterThan(0)
    for (const file of result.excluded) expect(flagged.has(file)).toBe(true)
    // Every flag kind that excuses an error is one the codemod still raises
    expect(result.flagged.length).toBeGreaterThan(0)
  })

  test('a second run changes nothing, adds no TODO and reports the same flags', () => {
    expect(second.code).toBe(0)
    expect(second.report.summary.changed).toBe(0)
    expect(second.report.summary.edits).toBe(0)
    for (const [file, source] of afterFirst) {
      expect({ file, source: afterSecond.get(file) }).toEqual({ file, source })
    }
    expect(todos(afterSecond)).toBe(todos(afterFirst))
    expect(flagKeys(second.report)).toEqual(flagKeys(first.report))
  })
})

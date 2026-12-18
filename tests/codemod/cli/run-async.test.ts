import {
  TRANSFORM_GROUPS,
  discoverFiles,
  runTransforms,
  runTransformsAsync,
  transformSource,
  transformSteps,
  type Edit,
  type RunProgress,
  type Transform,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const FIXTURES = path.join(import.meta.dir, '..')

let dir: string
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-async-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

/** Every fixture input, as a v1 app, in `dir/<copy>`. */
function fixtureApp(copy: string) {
  const root = path.join(dir, copy)
  for (const folder of readdirSync(FIXTURES, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue
    for (const name of readdirSync(path.join(FIXTURES, folder.name))) {
      if (!name.includes('.input.')) continue
      mkdirSync(path.join(root, folder.name), { recursive: true })
      cpSync(
        path.join(FIXTURES, folder.name, name),
        path.join(root, folder.name, name.replace('.input.', '.')),
      )
    }
  }
  writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ dependencies: { '@cerberus-design/react': '^1.9.0' } }),
  )
  return root
}

const snapshot = (root: string, files: string[]) =>
  files.map((file) => readFileSync(path.join(root, file), 'utf8'))

/** Appends a marker; reads `.ts` files only. */
const marker = (name: string, accepts = (f: string) => f.endsWith('.ts')) =>
  ({
    name,
    title: name,
    description: name,
    accepts,
    apply(source, context) {
      context.edit(1, 'x', name)
      return `${source}// ${name}\n`
    },
  }) satisfies Transform

describe('transformSteps', () => {
  test('yields each transform once and returns what transformSource does', () => {
    const transforms = [marker('a'), marker('b', () => false), marker('c')]
    const steps = transformSteps('x\n', { file: 'f.ts', transforms })
    const names: string[] = []
    let step = steps.next()
    while (!step.done) {
      names.push(step.value)
      step = steps.next()
    }
    expect(names).toEqual(['a', 'b', 'c'])
    expect(step.value).toEqual(
      transformSource('x\n', { file: 'f.ts', transforms }),
    )
    expect(step.value.output).toBe('x\n// a\n// c\n')
  })
})

describe('runTransformsAsync', () => {
  test('gives the same result and files as runTransforms on every fixture', async () => {
    const sync = fixtureApp('sync')
    const async = fixtureApp('async')
    const transforms = TRANSFORM_GROUPS.v2
    const files = discoverFiles(['.'], sync)
    const relative = files.map((f) => path.relative(sync, f))
    expect(relative.length).toBeGreaterThan(40)

    const syncEdits: Edit[] = []
    const syncFlags: string[] = []
    const expected = runTransforms({
      files,
      transforms,
      cwd: sync,
      write: true,
      onEdit: (e) => syncEdits.push(e),
      onFlag: (f) => syncFlags.push(`${f.file}:${f.line}`),
    })
    const asyncEdits: Edit[] = []
    const asyncFlags: string[] = []
    const actual = await runTransformsAsync({
      files: relative.map((f) => path.join(async, f)),
      transforms,
      cwd: async,
      write: true,
      onEdit: (e) => asyncEdits.push(e),
      onFlag: (f) => asyncFlags.push(`${f.file}:${f.line}`),
    })

    expect(actual).toEqual(expected)
    expect(expected.changed.length).toBeGreaterThan(20)
    expect(snapshot(async, relative)).toEqual(snapshot(sync, relative))
    // The same edits stream, transform by transform instead of file by file
    expect(asyncEdits).toHaveLength(syncEdits.length)
    expect(new Set(asyncEdits)).toEqual(new Set(syncEdits))
    const order = asyncEdits.map((e) =>
      transforms.findIndex((t) => t.name === e.transform),
    )
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(asyncFlags).toEqual(syncFlags)
    // Two runs over every fixture: 3–5s on CI, past bun's 5s default
  }, 30_000)

  test('without write, leaves the files alone', async () => {
    const root = fixtureApp('dry')
    const files = discoverFiles(['.'], root)
    const before = snapshot(
      root,
      files.map((f) => path.relative(root, f)),
    )
    const result = await runTransformsAsync({
      files,
      transforms: TRANSFORM_GROUPS.v2,
      cwd: root,
      write: false,
    })
    expect(result.changed.length).toBeGreaterThan(0)
    expect(
      snapshot(
        root,
        files.map((f) => path.relative(root, f)),
      ),
    ).toEqual(before)
  })

  test('reports progress transform by transform and waits on onTransformEnd', async () => {
    const files = ['a.ts', 'b.ts', 'c.css'].map((name) => {
      writeFileSync(path.join(dir, name), 'x\n')
      return path.join(dir, name)
    })
    const log: string[] = []
    const progress: RunProgress[] = []
    const result = await runTransformsAsync({
      files,
      transforms: [marker('one'), marker('two', () => true)],
      cwd: dir,
      write: true,
      sliceMs: 0,
      onProgress: (p) => {
        progress.push(p)
        log.push(`${p.transform} ${p.done}/${p.total}`)
      },
      onTransformEnd: async (name, index) => {
        await new Promise((resolve) => setTimeout(resolve, 5))
        log.push(`end ${name} ${index}`)
      },
    })
    expect(log).toEqual([
      'one 1/2',
      'one 2/2',
      'end one 0',
      'two 1/3',
      'two 2/3',
      'two 3/3',
      'end two 1',
    ])
    expect(progress[0]).toEqual({
      transform: 'one',
      index: 0,
      done: 1,
      total: 2,
    })
    expect(result.counts).toEqual({
      one: { files: 2, edits: 2, flags: 0 },
      two: { files: 3, edits: 3, flags: 0 },
    })
    expect(readFileSync(path.join(dir, 'c.css'), 'utf8')).toBe('x\n// two\n')
  })

  test('lets the event loop run between files', async () => {
    const files = Array.from({ length: 5 }, (_, i) => {
      const file = path.join(dir, `${i}.ts`)
      writeFileSync(file, 'x\n')
      return file
    })
    let ticks = 0
    const timer = setInterval(() => ticks++, 0)
    const slow = marker('slow')
    await runTransformsAsync({
      files,
      transforms: [
        {
          ...slow,
          apply(source, context) {
            const until = performance.now() + 3
            while (performance.now() < until) {
              // Busy, like a big file
            }
            return slow.apply(source, context)
          },
        },
      ],
      cwd: dir,
      write: false,
      sliceMs: 1,
    })
    clearInterval(timer)
    expect(ticks).toBeGreaterThan(0)
  })

  test('stops between files and writes nothing when aborted', async () => {
    const files = ['a.ts', 'b.ts', 'c.ts'].map((name) => {
      writeFileSync(path.join(dir, name), 'x\n')
      return path.join(dir, name)
    })
    const controller = new AbortController()
    const run = runTransformsAsync({
      files,
      transforms: [marker('one')],
      cwd: dir,
      write: true,
      sliceMs: 0,
      signal: controller.signal,
      onProgress: (p) => {
        if (p.done === 2) controller.abort(new Error('stopped'))
      },
    })
    await expect(run).rejects.toThrow('stopped')
    for (const file of files) expect(readFileSync(file, 'utf8')).toBe('x\n')

    // Aborted at the end of a transform, and before it starts
    const late = new AbortController()
    await expect(
      runTransformsAsync({
        files,
        transforms: [marker('one')],
        cwd: dir,
        write: true,
        signal: late.signal,
        onTransformEnd: () => late.abort(new Error('late')),
      }),
    ).rejects.toThrow('late')
    await expect(
      runTransformsAsync({
        files,
        transforms: [marker('one')],
        cwd: dir,
        write: true,
        signal: AbortSignal.abort(new Error('early')),
      }),
    ).rejects.toThrow('early')
    for (const file of files) expect(readFileSync(file, 'utf8')).toBe('x\n')
  })

  test('with no transforms, reads the files and changes nothing', async () => {
    const file = path.join(dir, 'a.ts')
    writeFileSync(file, 'x\n')
    const result = await runTransformsAsync({
      files: [file],
      transforms: [],
      cwd: dir,
      write: true,
    })
    expect(result).toEqual(
      runTransforms({ files: [file], transforms: [], cwd: dir, write: true }),
    )
    expect(result.scanned).toBe(1)
  })
})

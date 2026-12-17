/**
 * `writeChanges` writes every changed file or none: each change is staged in
 * a temporary file next to it, and only renamed into place once all of them
 * are staged.
 */
import {
  stagedPath,
  writeChanges,
  type RunResult,
  type WriteFs,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import path from 'node:path'

const CWD = path.resolve('/app')

function result(...files: string[]): RunResult {
  return {
    scanned: files.length,
    changed: files.map((file) => ({
      file,
      before: 'old',
      after: `new ${file}`,
      transforms: ['v2/imports'],
    })),
    edits: [],
    flags: [],
    errors: [],
    counts: {},
  }
}

/** An in-memory file system that fails the calls `fail` names. */
function fakeFs(fail: Partial<Record<keyof WriteFs, string>> = {}) {
  const files = new Map<string, string>()
  const calls: string[] = []
  const check = (call: keyof WriteFs, file: string) => {
    calls.push(`${call} ${path.relative(CWD, file)}`)
    if (fail[call] && file.includes(fail[call])) {
      throw new Error(`${call} failed\nstack`)
    }
  }
  const fs: WriteFs = {
    access: (file) => check('access', file),
    mode: () => 0o100644,
    write: (file, text) => {
      check('write', file)
      files.set(file, text)
    },
    rename: (from, to) => {
      check('rename', to)
      files.set(to, files.get(from) as string)
      files.delete(from)
    },
    remove: (file) => {
      calls.push(`remove ${path.relative(CWD, file)}`)
      files.delete(file)
    },
  }
  return { fs, files, calls }
}

describe('writeChanges', () => {
  test('stages every file, then renames them into place', () => {
    const { fs, files, calls } = fakeFs()
    const run = result('src/a.ts', 'src/b.ts')
    writeChanges(run, CWD, fs)
    expect(run.errors).toEqual([])
    expect(run.unwritten).toBeUndefined()
    expect([...files.keys()]).toEqual([
      path.join(CWD, 'src/a.ts'),
      path.join(CWD, 'src/b.ts'),
    ])
    // Nothing is renamed before everything is staged
    expect(calls.map((call) => call.split(' ')[0])).toEqual([
      'access',
      'write',
      'access',
      'write',
      'rename',
      'rename',
    ])
  })

  test('writes nothing when one file cannot be staged', () => {
    const { fs, files, calls } = fakeFs({ access: 'b.ts' })
    const run = result('src/a.ts', 'src/b.ts')
    writeChanges(run, CWD, fs)
    expect(run.unwritten).toBe(true)
    expect(run.errors).toEqual([
      { file: 'src/b.ts', transform: 'write', message: 'access failed' },
    ])
    expect(files.size).toBe(0)
    expect(calls).toContain(
      `remove ${path.join('src', '.a.ts.cerberus-codemod.tmp')}`,
    )
  })

  test('a rename that fails is an error, and its temporary file goes', () => {
    const { fs, files } = fakeFs({ rename: 'a.ts' })
    const run = result('src/a.ts', 'src/b.ts')
    writeChanges(run, CWD, fs)
    expect(run.unwritten).toBeUndefined()
    expect(run.errors).toEqual([
      { file: 'src/a.ts', transform: 'write', message: 'rename failed' },
    ])
    expect([...files.keys()]).toEqual([path.join(CWD, 'src/b.ts')])
  })

  test('stages next to the file, hidden', () => {
    expect(stagedPath(path.join(CWD, 'src/a.tsx'))).toBe(
      path.join(CWD, 'src/.a.tsx.cerberus-codemod.tmp'),
    )
  })
})

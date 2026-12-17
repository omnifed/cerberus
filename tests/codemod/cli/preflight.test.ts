/**
 * The pieces the interactive mode reads before a run.
 */
import {
  CERBERUS_PACKAGES,
  cerberusPackage,
  gitHead,
  importsCerberus,
  porcelainPath,
  targetVersion,
  writeReport,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}
const pkg = (deps: Record<string, Record<string, string>>) =>
  JSON.stringify(deps)

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-preflight-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

describe('cerberusPackage', () => {
  test('reads the installed version over the range', () => {
    write(
      'package.json',
      pkg({ dependencies: { '@cerberus-design/react': '^1.9.0' } }),
    )
    write(
      'node_modules/@cerberus-design/react/package.json',
      '{"version":"1.9.4"}',
    )
    expect(cerberusPackage(dir)).toEqual({
      name: '@cerberus-design/react',
      version: '1.9.4',
      installed: true,
      status: 'supported',
    })
  })

  test('falls back to the range when nothing is installed', () => {
    write(
      'package.json',
      pkg({ peerDependencies: { '@cerberus/react': '~1.9.2' } }),
    )
    expect(cerberusPackage(dir)).toEqual({
      name: '@cerberus/react',
      version: '~1.9.2',
      installed: false,
      status: 'supported',
    })
  })

  test('an installed package.json without a version counts as not installed', () => {
    write(
      'package.json',
      pkg({ dependencies: { '@cerberus-design/react': '1.9.0' } }),
    )
    write('node_modules/@cerberus-design/react/package.json', '{}')
    expect(cerberusPackage(dir)?.installed).toBe(false)
  })

  test('walks up from a workspace to the package that lists it', () => {
    write(
      'package.json',
      pkg({ devDependencies: { '@cerberus-design/react': '2.0.0' } }),
    )
    write('apps/web/package.json', pkg({ dependencies: { react: '19' } }))
    write('apps/web/src/a.ts', '')
    expect(cerberusPackage(path.join(dir, 'apps/web'))?.status).toBe('v2')
  })

  test('statuses', () => {
    const statusOf = (version: string) => {
      write(
        'package.json',
        pkg({ dependencies: { '@cerberus-design/react': version } }),
      )
      return cerberusPackage(dir)?.status
    }
    expect(statusOf('1.8.3')).toBe('older')
    expect(statusOf('0.9.0')).toBe('older')
    expect(statusOf('1')).toBe('older')
    expect(statusOf('^1.10.0')).toBe('supported')
    expect(statusOf('3')).toBe('v2')
    expect(statusOf('latest')).toBe('unknown')
    expect(statusOf('workspace:*')).toBe('unknown')
  })

  test('null when no package.json lists it', () => {
    write('package.json', 'not json')
    expect(cerberusPackage(path.join(dir))).toBeNull()
    expect(CERBERUS_PACKAGES).toContain('@cerberus-design/react')
  })
})

describe('importsCerberus', () => {
  test.each([
    [`import { Button } from '@cerberus-design/react'`, true],
    [`import { Button } from "@cerberus/react"`, true],
    [`export * from '@cerberus-design/react/button'`, true],
    [`const x = require('@cerberus-design/react')`, true],
    [`const m = await import('@cerberus/react')`, true],
    [`import 'react'`, false],
    [`// '@cerberus-design/react' in a comment, no specifier keyword`, false],
    [``, false],
  ])('%s → %p', (source, expected) => {
    expect(importsCerberus(source)).toBe(expected)
  })

  test('stays fast on long runs of spaces (CodeQL js/polynomial-redos)', () => {
    const start = performance.now()
    expect(importsCerberus(`from${' '.repeat(100_000)}x`)).toBe(false)
    expect(
      importsCerberus(`require(${' '.repeat(100_000)}'@cerberus/react')`),
    ).toBe(true)
    expect(performance.now() - start).toBeLessThan(500)
  })
})

describe('gitHead', () => {
  const git = (...args: string[]) =>
    spawnSync('git', args, { cwd: dir, encoding: 'utf8' })

  test('null outside git', () => {
    expect(gitHead(dir)).toBeNull()
  })

  test('a new repository has a branch and no commit', () => {
    git('init', '-q', '-b', 'trunk')
    expect(gitHead(dir)).toEqual({ branch: 'trunk', commit: null })
  })

  test('branch and short commit', () => {
    git('init', '-q', '-b', 'main')
    write('a.txt', 'a')
    git('add', '.')
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-qm',
      'x',
    )
    const head = gitHead(dir)
    expect(head?.branch).toBe('main')
    expect(head?.commit).toMatch(/^[0-9a-f]{7,}$/)
  })
})

describe('porcelainPath', () => {
  test.each([
    [' M src/a.ts', 'src/a.ts'],
    ['?? cerberus-v2-report.json', 'cerberus-v2-report.json'],
    ['R  old.ts -> new.ts', 'new.ts'],
    ['?? "with space.ts"', 'with space.ts'],
    ['?? "caf\\303\\251.ts"', 'caf\\303\\251.ts'],
  ])('%s', (line, expected) => {
    expect(porcelainPath(line)).toBe(expected)
  })
})

describe('writeReport', () => {
  const report = { version: 1 } as never

  test('creates the folder and returns the path from cwd', () => {
    expect(writeReport(dir, 'out/deep/report.json', report)).toBe(
      path.join('out', 'deep', 'report.json'),
    )
    expect(
      JSON.parse(readFileSync(path.join(dir, 'out/deep/report.json'), 'utf8')),
    ).toEqual({
      version: 1,
    })
  })

  test('returns an absolute path outside cwd', () => {
    const inner = path.join(dir, 'app')
    mkdirSync(inner)
    expect(writeReport(inner, '../report.json', report)).toBe(
      path.join(dir, 'report.json'),
    )
  })
})

describe('targetVersion', () => {
  test('major and minor', () => {
    expect(targetVersion('2.1.0')).toBe('v2.1')
    expect(targetVersion('2.0.0-rc.3')).toBe('v2.0')
  })
})

import { main, packageVersion, usePlainOutput } from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const V1 = `import { Thead, MenuTrigger } from '@cerberus-design/react'\n\nexport const A = () => <Thead><MenuTrigger /></Thead>\n`
const TODO =
  '// TODO(cerberus-v2): MenuTrigger is Menu.Trigger with asChild in v2: write <Menu.Trigger asChild>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu'
const V2 = `${TODO}\nimport { Table, MenuTrigger } from '@cerberus-design/react'\n\nexport const A = () => <Table.Header><MenuTrigger /></Table.Header>\n`

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}
const read = (file: string) => readFileSync(path.join(dir, file), 'utf8')
const git = (...args: string[]) =>
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' })

async function cli(argv: string[], env: Record<string, string> = {}) {
  const out: string[] = []
  const err: string[] = []
  const code = await main(argv, {
    cwd: dir,
    env,
    isTTY: false,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  })
  return { code, stdout: out.join('\n'), stderr: err.join('\n') }
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-cli-'))
  write('src/a.tsx', V1)
  write('src/plain.ts', 'export const x = 1\n')
  git('init', '-q')
  git('add', '-A')
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    'commit',
    '-qm',
    'init',
  )
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('main', () => {
  test('rewrites files and prints a summary', async () => {
    const { code, stdout } = await cli(['v2', 'src'])
    expect(code).toBe(0)
    expect(read('src/a.tsx')).toBe(V2)
    expect(read('src/plain.ts')).toBe('export const x = 1\n')
    expect(stdout).toContain('Scanned 2 files, changed 1 file.')
    expect(stdout).toContain('v2/imports  1 file     1 edit     1 flag')
    expect(stdout).toContain('Needs a decision (1):')
    expect(stdout).toContain(
      'src/a.tsx:2  MenuTrigger is Menu.Trigger with asChild',
    )
    expect(stdout).toContain('Run your formatter')
  })

  test('--dry-run prints the diff and writes nothing', async () => {
    write('src/a.tsx', V1) // leave the tree dirty: a dry run doesn't mind
    git('add', '-A')
    write('src/b.tsx', V1)
    const { code, stdout } = await cli(['v2', '--dry-run'])
    expect(code).toBe(0)
    expect(read('src/a.tsx')).toBe(V1)
    expect(stdout).toContain(
      `--- a/src/a.tsx\n+++ b/src/a.tsx\n@@ -1,3 +1,4 @@\n-import { Thead, MenuTrigger } from '@cerberus-design/react'\n+${TODO}`,
    )
    expect(stdout).toContain(
      "-import { Thead, MenuTrigger } from '@cerberus-design/react'",
    )
    expect(stdout).toContain(
      '+export const A = () => <Table.Header><MenuTrigger /></Table.Header>',
    )
    expect(stdout).toContain('would change 2 files')
    expect(stdout).toContain('Run again without --dry-run')
  })

  test('refuses a dirty git tree unless --force', async () => {
    for (let i = 0; i < 12; i++) write(`src/new-${i}.ts`, '')
    const refused = await cli(['v2'])
    expect(refused.code).toBe(1)
    expect(refused.stderr).toContain('The git tree has uncommitted changes.')
    expect(refused.stderr).toContain('…and 2 more')
    expect(refused.stderr).toContain('--force')
    expect(read('src/a.tsx')).toBe(V1)

    const forced = await cli(['v2', '--force'])
    expect(forced.code).toBe(0)
    expect(read('src/a.tsx')).toBe(V2)
  })

  test('warns outside a git repository and still runs', async () => {
    rmSync(path.join(dir, '.git'), { recursive: true, force: true })
    const { code, stderr } = await cli(['v2'])
    expect(code).toBe(0)
    expect(stderr).toContain('Not a git repository')
    expect(read('src/a.tsx')).toBe(V2)
  })

  test('--report writes the JSON report', async () => {
    const { code, stdout } = await cli([
      'v2',
      '--dry-run',
      '--report',
      'out/report.json',
    ])
    expect(code).toBe(0)
    expect(stdout).toContain('Report: out/report.json')
    const report = JSON.parse(read('out/report.json'))
    expect(report).toMatchObject({
      reportVersion: 1,
      codemod: { name: '@cerberus-design/codemod', version: packageVersion() },
      target: 'v2',
      dryRun: true,
      paths: ['.'],
      summary: { scanned: 2, changed: 1, edits: 1, flags: 1, errors: 0 },
      files: [{ file: 'src/a.tsx', transforms: ['v2/imports'] }],
    })
    expect(report.flags[0]).toMatchObject({
      file: 'src/a.tsx',
      line: 2,
      transform: 'v2/imports',
    })
    expect(report.edits[0]).toMatchObject({ from: 'Thead', to: 'Table.Header' })
  })

  test('reports files it could not parse and exits 1', async () => {
    write('src/broken.tsx', 'export const = (\n')
    const { code, stdout } = await cli(['v2', '--dry-run'])
    expect(code).toBe(1)
    // Every JS transform that reads it reports it
    expect(stdout).toContain('Could not transform (')
    expect(stdout).toContain(
      'src/broken.tsx (v2/imports): Unexpected token (1:13)',
    )
  })

  test('help, version and bad arguments', async () => {
    expect((await cli(['--help'])).stdout).toContain('Usage: cerberus-codemod')
    expect((await cli(['--version'])).stdout).toBe(packageVersion())
    const bad = await cli(['v9'])
    expect(bad.code).toBe(1)
    expect(bad.stderr).toContain('Unknown transform: v9')
    const missing = await cli(['v2', 'nope'])
    expect(missing.code).toBe(1)
    expect(missing.stderr).toBe('No such file or folder: nope')
    expect(existsSync(path.join(dir, 'nope'))).toBe(false)
  })
})

describe('usePlainOutput', () => {
  test('is on for --plain, CI, NO_COLOR and non-TTY output', () => {
    expect(usePlainOutput(false, { env: {}, isTTY: true })).toBe(false)
    expect(usePlainOutput(true, { env: {}, isTTY: true })).toBe(true)
    expect(usePlainOutput(false, { env: {}, isTTY: false })).toBe(true)
    expect(usePlainOutput(false, { env: { CI: 'true' }, isTTY: true })).toBe(
      true,
    )
    expect(usePlainOutput(false, { env: { NO_COLOR: '' }, isTTY: true })).toBe(
      true,
    )
  })
})

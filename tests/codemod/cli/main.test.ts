import { main, packageVersion, usePlainOutput } from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const V1 = `import { Thead, FileUploadContent } from '@cerberus-design/react'\n\nexport const A = () => <Thead><FileUploadContent /></Thead>\n`
const TODO =
  '// TODO(cerberus-v2): FileUploadContent was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed]'
const V2 = `${TODO}\nimport { Table, FileUploadContent } from '@cerberus-design/react'\n\nexport const A = () => <Table.Header><FileUploadContent /></Table.Header>\n`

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
    // Agent first: the skill command, the prompt, then what only a person does
    expect(stdout).toContain('Let your agent finish:')
    expect(stdout).toMatch(/npx @cerberus-design\/codemod@\S+ finish/)
    expect(stdout).toContain(
      'opens Claude Code with "Finish the Cerberus v2 migration"',
    )
    expect(stdout).toContain('Only you (the agent walks you through each one):')
    expect(stdout.indexOf('Only you:')).toBeLessThan(
      stdout.indexOf('TODO comments (1):'),
    )
    expect(stdout).toContain('src/a.tsx:2  FileUploadContent was removed')
    expect(stdout).toContain('Next steps by hand (the agent does these):')
    expect(stdout).toContain('Run your formatter')
    expect(existsSync(path.join(dir, '.claude'))).toBe(false)
    expect(stdout).toContain(
      '    "paths": { "styled-system/*": ["./styled-system/*"] }',
    )
  })

  test('a second run changes nothing and reports the same flags', async () => {
    const first = await cli(['v2', '--report', 'first.json'])
    git('add', '-A')
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-qm',
      'v2',
    )
    const second = await cli(['v2', '--report', 'second.json'])
    expect(first.code).toBe(0)
    expect(second.code).toBe(0)
    expect(read('src/a.tsx')).toBe(V2)
    expect(second.stdout).toContain('Scanned 2 files, changed 0 files.')
    const [a, b] = ['first.json', 'second.json'].map((f) => JSON.parse(read(f)))
    expect(b.flags).toEqual(a.flags)
    expect(b.status).toBe('flags')
    expect(b.files).toEqual([
      { file: 'src/a.tsx', changed: false, transforms: [], edits: 0, flags: 1 },
    ])
  })

  test('--dry-run prints the diff and writes nothing', async () => {
    write('src/a.tsx', V1) // leave the tree dirty: a dry run doesn't mind
    git('add', '-A')
    write('src/b.tsx', V1)
    const { code, stdout } = await cli(['v2', '--dry-run'])
    expect(code).toBe(0)
    expect(read('src/a.tsx')).toBe(V1)
    expect(stdout).toContain(
      `--- a/src/a.tsx\n+++ b/src/a.tsx\n@@ -1,3 +1,4 @@\n-import { Thead, FileUploadContent } from '@cerberus-design/react'\n+${TODO}`,
    )
    expect(stdout).toContain(
      "-import { Thead, FileUploadContent } from '@cerberus-design/react'",
    )
    expect(stdout).toContain(
      '+export const A = () => <Table.Header><FileUploadContent /></Table.Header>',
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
    write('src/b.html', '<html data-color-mode="dark"></html>\n')
    const { code, stdout } = await cli([
      'v2',
      '--dry-run',
      '--report',
      'out/report.json',
    ])
    expect(code).toBe(0)
    expect(stdout).toContain('Report: out/report.json')
    const report = JSON.parse(read('out/report.json'))
    expect(Object.keys(report)).toEqual([
      'reportVersion',
      'codemod',
      'target',
      'transforms',
      'paths',
      'dryRun',
      'written',
      'guide',
      'status',
      'summary',
      'counts',
      'files',
      'flags',
      'edits',
      'errors',
      'unscanned',
      'nextSteps',
    ])
    expect(report).toMatchObject({
      reportVersion: 1,
      codemod: { name: '@cerberus-design/codemod', version: packageVersion() },
      target: 'v2',
      transforms: ['v2/imports', 'v2/config', 'v2/styling', 'v2/props'],
      dryRun: true,
      written: false,
      paths: ['.'],
      status: 'flags',
      summary: { scanned: 3, changed: 2, edits: 1, flags: 2, errors: 0 },
      counts: {
        'v2/imports': { files: 1, edits: 1, flags: 1 },
        'v2/styling': { files: 1, edits: 0, flags: 1 },
      },
      errors: [],
    })
    expect(report.files).toEqual([
      {
        file: 'src/a.tsx',
        changed: true,
        transforms: ['v2/imports'],
        edits: 1,
        flags: 1,
      },
      {
        file: 'src/b.html',
        changed: true,
        transforms: ['v2/styling'],
        edits: 0,
        flags: 1,
      },
    ])
    expect(report.flags[0]).toEqual({
      transform: 'v2/imports',
      rule: 'file-upload-content-removed',
      file: 'src/a.tsx',
      line: 2,
      message:
        'FileUploadContent was removed. Use a div with className={fileUploader().label}.',
      url: 'https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces',
      comment: TODO,
    })
    expect(report.flags[1].comment).toStartWith('<!-- TODO(cerberus-v2): ')
    // Edit lines are in the file before the run
    expect(report.edits).toEqual([
      {
        transform: 'v2/imports',
        file: 'src/a.tsx',
        line: 1,
        from: 'Thead',
        to: 'Table.Header',
      },
    ])
    expect(report.nextSteps.map((s: { id: string }) => s.id)).toEqual([
      'write',
      'install',
      'codegen',
      'aliases',
      'decisions',
      'changed-behavior',
    ])
  })

  test('the report says errors when a file fails', async () => {
    write('src/broken.tsx', 'export const = (\n')
    const { code } = await cli(['v2', '--dry-run', '--report', 'r.json'])
    expect(code).toBe(1)
    const report = JSON.parse(read('r.json'))
    expect(report.status).toBe('errors')
    expect(report.errors[0]).toMatchObject({
      file: 'src/broken.tsx',
      transform: 'v2/imports',
    })
  })

  test('a file it cannot write: nothing is written, the report says why', async () => {
    write('src/b.tsx', "import { Tbody } from '@cerberus-design/react'\n")
    git('add', '-A')
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-qm',
      'b',
    )
    chmodSync(path.join(dir, 'src/a.tsx'), 0o444)
    try {
      const { code, stdout } = await cli(['v2', '--report', 'r.json'])
      expect(code).toBe(1)
      expect(stdout).toContain('would change 2 files')
      expect(stdout).toContain('Nothing was written')
      expect(stdout).toContain('src/a.tsx (write): EACCES')
      expect(read('src/a.tsx')).toBe(V1)
      // The writable file isn't written either
      expect(read('src/b.tsx')).toContain('Tbody')
      expect(
        existsSync(path.join(dir, 'src/.b.tsx.cerberus-codemod.tmp')),
      ).toBe(false)
      const report = JSON.parse(read('r.json'))
      expect(report).toMatchObject({ status: 'errors', written: false })
    } finally {
      chmodSync(path.join(dir, 'src/a.tsx'), 0o644)
    }
  })

  test('lists the MDX files that import Cerberus, and leaves them alone', async () => {
    const MDX = "import { Thead } from '@cerberus-design/react'\n\n<Thead />\n"
    write('docs/a.mdx', MDX)
    write('docs/b.mdx', '# No Cerberus here\n')
    write('docs/ignored/c.mdx', MDX)
    write('.gitignore', 'docs/ignored/\n')
    const { code, stdout } = await cli([
      'v2',
      '--dry-run',
      '--report',
      'r.json',
    ])
    expect(code).toBe(0)
    expect(stdout).toContain(
      "Not scanned (1): MDX files that import Cerberus. The codemod doesn't read MDX.\n  docs/a.mdx",
    )
    expect(stdout).toContain(
      "Migrate the MDX file that imports Cerberus by hand: the codemod doesn't read MDX.",
    )
    expect(read('docs/a.mdx')).toBe(MDX)
    const report = JSON.parse(read('r.json'))
    expect(report.unscanned).toEqual(['docs/a.mdx'])
    expect(report.summary.scanned).toBe(2)
    expect(report.nextSteps.map((step: { id: string }) => step.id)).toContain(
      'mdx',
    )
  })

  test('a report outside the folder is shown with its absolute path', async () => {
    const outside = mkdtempSync(path.join(tmpdir(), 'codemod-report-'))
    try {
      const file = path.join(outside, 'r.json')
      const { stdout } = await cli(['v2', '--dry-run', '--report', file])
      expect(stdout).toContain(`Report: ${file}`)
      expect(existsSync(file)).toBe(true)
    } finally {
      rmSync(outside, { recursive: true, force: true })
    }
  })

  test('the report is clean when nothing needs a person', async () => {
    write('src/a.tsx', "import { Thead } from '@cerberus-design/react'\n")
    const { code } = await cli(['v2', '--force', '--report', 'r.json'])
    expect(code).toBe(0)
    const report = JSON.parse(read('r.json'))
    expect(report.status).toBe('clean')
    expect(report.nextSteps[0].id).toBe('format')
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

// #2945: a second run, after the migration and the upgrade, made no edits and
// had printed the install and path alias steps again
describe('a second run', () => {
  const commit = (message: string) => {
    git('add', '-A')
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-qm',
      message,
    )
  }
  const installed = (name: string, version: string) =>
    write(
      `node_modules/${name}/package.json`,
      JSON.stringify({ name, version }),
    )
  const steps = (report: { nextSteps: Array<{ id: string }> }) =>
    report.nextSteps.map((step) => step.id)

  beforeEach(() => {
    write('.gitignore', 'node_modules\n')
    write('package-lock.json', '{}')
    write(
      'package.json',
      JSON.stringify({
        dependencies: { '@cerberus-design/react': '^1.9.0' },
        devDependencies: { '@pandacss/dev': '^1.12.3' },
      }),
    )
    installed('@cerberus-design/react', '1.9.0')
    installed('@pandacss/dev', '1.12.3')
    commit('v1 app')
  })

  test('after the upgrade: no install or alias step', async () => {
    const first = await cli(['v2', '--report', 'r1.json'])
    expect(first.code).toBe(0)
    expect(steps(JSON.parse(read('r1.json')))).toContain('install')
    // The person follows the install step
    write(
      'package.json',
      JSON.stringify({
        dependencies: { '@cerberus-design/react': '^2' },
        devDependencies: { '@pandacss/dev': '^2' },
      }),
    )
    installed('@cerberus-design/react', '2.0.0')
    installed('@pandacss/dev', '2.8.0')
    commit('migrated')

    const second = await cli(['v2', '--report', 'r2.json'])
    expect(second.code).toBe(0)
    expect(second.stdout).toContain('changed 0 files')
    expect(second.stdout).not.toContain('Upgrade the packages')
    expect(second.stdout).not.toContain('Point styled-system/*')
    expect(steps(JSON.parse(read('r2.json')))).toEqual([
      'format',
      'codegen',
      'decisions',
      'changed-behavior',
    ])
  })

  test('before the upgrade: the install step is still there', async () => {
    await cli(['v2'])
    commit('migrated')
    const second = await cli(['v2', '--report', 'r2.json'])
    expect(second.stdout).toContain('changed 0 files')
    expect(second.stdout).toContain(
      'npm install @cerberus-design/react@^2 && npm install -D @pandacss/dev@^2',
    )
    expect(steps(JSON.parse(read('r2.json')))).toContain('aliases')
  })
})

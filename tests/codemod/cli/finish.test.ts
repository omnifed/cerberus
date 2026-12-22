/**
 * The hand-off: `finish` (enter on the summary) upgrades the packages, runs
 * codegen, adds the skill and opens the agent. Commands and the agent are
 * fakes; files are real, in a temp folder.
 */
import {
  finish,
  handoffPrompt,
  markDone,
  mergeYamlList,
  mergeYamlMap,
  parseCliArgs,
  planFinish,
  setJsonCatalogs,
  setYamlCatalogs,
  type Runner,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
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

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}
const read = (file: string) => readFileSync(path.join(dir, file), 'utf8')

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-finish-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const WORKSPACE = `packages:
  - apps/*

# Shared versions
catalog:
  react: ^19.0.0 # pinned
  '@pandacss/dev': ^1.3.0

catalogs:
  cerberus:
    '@cerberus-design/react': ^1.9.0
    "@cerberus/panda-preset": jsr:^1.9.0

allowBuilds:
  esbuild: true
`

/** A pnpm monorepo with an app that takes Cerberus and Panda from catalogs. */
function monorepo() {
  write('pnpm-workspace.yaml', WORKSPACE)
  write('pnpm-lock.yaml', 'lockfileVersion: 9\n')
  write(
    'apps/admin/package.json',
    JSON.stringify({
      dependencies: {
        '@cerberus-design/react': 'catalog:cerberus',
        '@cerberus/panda-preset': 'catalog:cerberus',
      },
      devDependencies: { '@pandacss/dev': 'catalog:' },
    }),
  )
  write('apps/admin/panda.config.ts', 'export default {}\n')
  return path.join(dir, 'apps/admin')
}

describe('the settings file edits', () => {
  test('set catalog entries in place, keeping comments and quotes', () => {
    const out = setYamlCatalogs(
      WORKSPACE,
      new Map([
        ['default', [{ name: '@pandacss/dev', spec: '^2' }]],
        [
          'cerberus',
          [
            { name: '@cerberus-design/react', spec: '2.1.0-next.1.abc' },
            {
              name: '@cerberus/panda-preset',
              spec: 'npm:@jsr/cerberus__panda-preset@2.1.0-next.1.abc',
            },
            { name: '@cerberus/signals', spec: '^2' },
          ],
        ],
      ]),
    )
    expect(out).toContain('# Shared versions')
    expect(out).toContain('  react: ^19.0.0 # pinned')
    expect(out).toContain("  '@pandacss/dev': ^2\n")
    expect(out).toContain("    '@cerberus-design/react': 2.1.0-next.1.abc\n")
    expect(out).toContain(
      '    "@cerberus/panda-preset": npm:@jsr/cerberus__panda-preset@2.1.0-next.1.abc\n',
    )
    // A new entry joins its catalog, not the end of the file
    expect(out).toMatch(
      /panda-preset@2\.1\.0-next\.1\.abc\n {4}'@cerberus\/signals': \^2\n/,
    )
  })

  test('merge allowBuilds and minimumReleaseAgeExclude into what is there', () => {
    let out = mergeYamlMap(WORKSPACE, 'allowBuilds', [
      '@parcel/watcher',
      'esbuild',
    ])
    expect(out).toContain(
      "allowBuilds:\n  esbuild: true\n  '@parcel/watcher': true\n",
    )
    out = mergeYamlList(out, 'minimumReleaseAgeExclude', ['@cerberus-design/*'])
    out = mergeYamlList(out, 'minimumReleaseAgeExclude', [
      '@cerberus-design/*',
      '@jsr/cerberus__*',
    ])
    expect(out).toEndWith(
      "minimumReleaseAgeExclude:\n  - '@cerberus-design/*'\n  - '@jsr/cerberus__*'\n",
    )
  })

  test('rewrite an inline map or list as a block', () => {
    expect(
      mergeYamlMap('allowBuilds: {}\n', 'allowBuilds', ['@parcel/watcher']),
    ).toBe("allowBuilds:\n  '@parcel/watcher': true\n")
    expect(
      mergeYamlList(
        "minimumReleaseAgeExclude: ['a']\n",
        'minimumReleaseAgeExclude',
        ['b'],
      ),
    ).toBe('minimumReleaseAgeExclude:\n  - a\n  - b\n')
  })

  test('quote a value YAML would read as something else', () => {
    const spec = (value: string) =>
      setYamlCatalogs(
        'catalog:\n  a: 1\n',
        new Map([['default', [{ name: 'a', spec: value }]]]),
      )
    for (const plain of ['^2', '~2.0.0', 'npm:@jsr/x@^2', 'a:b:c']) {
      expect(spec(plain)).toBe(`catalog:\n  a: ${plain}\n`)
    }
    for (const quoted of ['>=2', '*', 'a:', 'a::', '@x/*', 'a b', 'true']) {
      expect(spec(quoted)).toBe(`catalog:\n  a: '${quoted}'\n`)
    }
  })

  test('take a long run of colons without slowing down', () => {
    const start = performance.now()
    mergeYamlList('', 'list', [`a${':!'.repeat(50_000)} `])
    expect(performance.now() - start).toBeLessThan(1000)
  })

  test('a catalog named __proto__ stays a plain key', () => {
    const out = setJsonCatalogs(
      '{"catalogs":{}}',
      new Map([['__proto__', [{ name: 'polluted', spec: '^2' }]]]),
    )
    expect(out).toContain('"__proto__"')
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  test('set catalog entries in package.json, under workspaces too', () => {
    const source =
      '{\n    "workspaces": { "packages": [], "catalog": { "@pandacss/dev": "^1" } }\n}\n'
    const out = setJsonCatalogs(
      source,
      new Map([['default', [{ name: '@pandacss/dev', spec: '^2' }]]]),
    )
    expect(JSON.parse(out).workspaces.catalog['@pandacss/dev']).toBe('^2')
    expect(out).toStartWith('{\n    "workspaces"')
    expect(out).toEndWith('}\n')
  })
})

describe('planFinish', () => {
  test('a pnpm monorepo: catalog entries, settings and one install', () => {
    const app = monorepo()
    const plan = planFinish(app, { version: '2.1.0-next.1.abc' })
    expect(plan.dir).toBe(app)
    expect(plan.files.map((f) => path.relative(dir, f.file))).toEqual([
      'pnpm-workspace.yaml',
    ])
    const [workspace] = plan.files
    expect(workspace.what).toBe(
      'set 3 catalog entries, allow @parcel/watcher to build, let the Cerberus canary past minimumReleaseAge',
    )
    expect(workspace.content).toContain(
      "'@cerberus-design/react': 2.1.0-next.1.abc",
    )
    expect(workspace.content).toContain(
      'npm:@jsr/cerberus__panda-preset@2.1.0-next.1.abc',
    )
    expect(workspace.content).toContain("'@parcel/watcher': true")
    expect(workspace.content).toContain("- '@jsr/cerberus__*'")
    expect(plan.install).toEqual([['pnpm', 'install']])
    expect(plan.codegen).toEqual([
      'pnpm',
      'exec',
      'panda',
      'codegen',
      '--clean',
    ])
    // Planning changes nothing
    expect(read('pnpm-workspace.yaml')).toBe(WORKSPACE)
  })

  test('a stable codemod sets its own version or newer, and no release-age settings', () => {
    const plan = planFinish(monorepo(), { version: '2.0.0' })
    expect(plan.files[0].content).toContain("'@cerberus-design/react': ^2.0.0")
    expect(plan.files[0].content).not.toContain('minimumReleaseAgeExclude')
  })

  test('an app already on v2 skips the install', () => {
    write(
      'package.json',
      JSON.stringify({
        dependencies: { '@cerberus-design/react': '^2.0.0' },
        devDependencies: { '@pandacss/dev': '^2.0.0' },
      }),
    )
    // Asked for, but not installed yet: still an install
    expect(planFinish(dir, { version: '2.0.0' }).skipped).toBeUndefined()
    write(
      'node_modules/@cerberus-design/react/package.json',
      '{"version":"2.0.0"}',
    )
    write('node_modules/@pandacss/dev/package.json', '{"version":"2.0.0"}')
    const plan = planFinish(dir, { version: '2.0.0' })
    expect(plan.skipped).toBe('already on v2')
    expect(plan.install).toEqual([])
  })
})

describe('finish', () => {
  const quiet = { stdout: () => {}, env: {} }

  test('upgrades, runs codegen, marks the report and opens the agent in the repo root', async () => {
    const app = monorepo()
    write('apps/admin/tsconfig.json', '{\n  "compilerOptions": {}\n}\n')
    write(
      'apps/admin/cerberus-v2-report.json',
      JSON.stringify({
        nextSteps: [{ id: 'install' }, { id: 'codegen' }, { id: 'aliases' }],
      }),
    )
    const ran: { argv: string[]; cwd: string }[] = []
    const launched: { argv: string[]; cwd: string }[] = []
    const code = await finish({
      ...quiet,
      cwd: app,
      version: '2.0.0',
      interactive: true,
      agent: 'claude',
      run: async (argv, { cwd }) => (ran.push({ argv, cwd }), 0),
      launch: async (argv, { cwd }) => (launched.push({ argv, cwd }), 7),
    })
    expect(code).toBe(7)
    expect(ran).toEqual([
      { argv: ['pnpm', 'install'], cwd: app },
      { argv: ['pnpm', 'exec', 'panda', 'codegen', '--clean'], cwd: app },
    ])
    expect(read('pnpm-workspace.yaml')).toContain(
      "'@cerberus-design/react': ^2",
    )
    const steps = JSON.parse(
      read('apps/admin/cerberus-v2-report.json'),
    ).nextSteps
    expect(steps.map((s: { done?: boolean }) => s.done)).toEqual([
      true,
      true,
      true,
    ])
    expect(
      JSON.parse(read('apps/admin/tsconfig.json')).compilerOptions.paths,
    ).toEqual({ 'styled-system/*': ['./styled-system/*'] })
    // No git here: the skill and the agent go to the app folder
    expect(
      existsSync(
        path.join(app, '.claude/skills/cerberus-v2-migration/SKILL.md'),
      ),
    ).toBe(true)
    expect(launched[0].argv[0]).toBe('claude')
    // The agent starts from what's left, not from a search
    expect(launched[0].argv[1]).toContain(
      'npx @cerberus-design/codemod@2.0.0 check',
    )
  })

  test('a failed install leaves a log for the agent and skips codegen', async () => {
    const app = monorepo()
    const lines: string[] = []
    const run: Runner = async (argv, { onOutput }) => {
      onOutput('ERR_PNPM_FETCH_404 nope\n')
      return argv[1] === 'install' ? 1 : 0
    }
    const copied: string[] = []
    const code = await finish({
      env: {},
      stdout: (text) => lines.push(text),
      cwd: app,
      version: '2.0.0',
      interactive: true,
      agent: null,
      run,
      copy: (text) => (copied.push(text), true),
    })
    expect(code).toBe(1)
    expect(read('apps/admin/cerberus-v2-install.log')).toContain(
      'ERR_PNPM_FETCH_404',
    )
    expect(lines.join('\n')).toContain(
      'The upgrade failed (pnpm install exited 1)',
    )
    expect(lines.join('\n')).not.toContain('$ pnpm exec panda codegen')
    expect(copied[0]).toContain(
      'The package upgrade failed (pnpm install exited 1). Its output is in cerberus-v2-install.log: fix that first.',
    )
  })

  test('a failed codegen leaves its output, without color codes, for the agent', async () => {
    const app = monorepo()
    const lines: string[] = []
    await finish({
      env: {},
      stdout: (text) => lines.push(text),
      cwd: app,
      version: '2.0.0',
      interactive: false,
      run: async (argv, { onOutput }) => {
        if (argv[0] === 'pnpm' && argv[1] === 'exec') {
          onOutput('\x1b[31merror\x1b[39m config_load_error\n')
          return 1
        }
        return 0
      },
    })
    expect(read('apps/admin/cerberus-v2-install.log')).toContain(
      'error config_load_error',
    )
    expect(read('apps/admin/cerberus-v2-install.log')).not.toContain('\x1b[')
    expect(lines.join('\n')).toContain(
      'panda codegen failed. Its output is in cerberus-v2-install.log: fix that first.',
    )
  })

  test('without a terminal it prints the prompt and opens nothing', async () => {
    const app = monorepo()
    const lines: string[] = []
    let launched = false
    await finish({
      env: {},
      stdout: (text) => lines.push(text),
      cwd: app,
      version: '2.0.0',
      interactive: false,
      agent: 'claude',
      run: async () => 0,
      launch: async () => ((launched = true), 0),
    })
    expect(launched).toBe(false)
    expect(lines.join('\n')).toContain('Give your agent this prompt')
  })
})

describe('the prompt and the report', () => {
  test('the prompt names the app and starts from check', () => {
    const prompt = handoffPrompt({
      app: 'apps/admin',
      command: 'npx @cerberus-design/codemod@2.1.0',
      install: { status: 'skipped', codegen: 'skipped' },
    })
    expect(prompt).toStartWith(
      'Finish the Cerberus v2 migration. The app is apps/admin.',
    )
    expect(prompt).toContain('npx @cerberus-design/codemod@2.1.0 check')
    expect(prompt).not.toContain('failed')
    // Launched through cmd on Windows: no double quotes
    expect(prompt).not.toContain('"')
  })

  test('markDone leaves a missing or broken report alone', () => {
    expect(markDone(path.join(dir, 'none.json'), ['install'])).toBe(false)
    write('bad.json', '{')
    expect(markDone(path.join(dir, 'bad.json'), ['install'])).toBe(false)
  })

  test('finish takes --agents and --report, and no paths', () => {
    expect(
      parseCliArgs(['finish', '--agents', 'claude', '--report', 'r.json']),
    ).toEqual({ kind: 'finish', agents: ['claude'], report: 'r.json' })
    expect(parseCliArgs(['finish', 'src'])).toEqual({
      kind: 'error',
      message: 'finish takes no paths.',
    })
  })
})

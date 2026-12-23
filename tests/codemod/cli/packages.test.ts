/**
 * How the codemod finds a project's Cerberus packages (#2918): the
 * `package.json` spec, then the package-manager catalog it points at, then
 * `node_modules`. And the install step it builds from them.
 */
import {
  ALLOW_BUILDS_SNIPPET,
  INSTALL_COMMAND,
  RELEASE_AGE_SNIPPET,
  TRANSFORM_GROUPS,
  buildReport,
  cerberusRange,
  cerberusId,
  cerberusMajorOf,
  cerberusPackage,
  designSystemFor,
  detectPackageManager,
  findCatalogs,
  formatSummary,
  installCommand,
  installStep,
  installedPackage,
  isPrerelease,
  nextSteps,
  onV2,
  parseSpec,
  parseYamlCatalogs,
  readProject,
  resolveDependency,
  runTransforms,
  upgradeSpec,
  type Dependency,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

/** What the install step sets for Cerberus packages: this codemod's version, or newer. */
const RANGE = cerberusRange()

let dir: string
const write = (file: string, content: string | object) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(
    full,
    typeof content === 'string' ? content : JSON.stringify(content),
  )
  return full
}
const at = (...parts: string[]) => path.join(dir, ...parts)

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-packages-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const dep = (name: string, spec: string) =>
  resolveDependency(name, spec, 'dependencies')

describe('parseSpec', () => {
  test('reads npm and JSR aliases, ranges, and specs with no range', () => {
    expect(
      parseSpec('@cerberus/react', 'npm:@cerberus-design/react@1.9.0'),
    ).toEqual({ package: '@cerberus-design/react', range: '1.9.0' })
    expect(parseSpec('left', 'npm:left-pad')).toEqual({
      package: 'left-pad',
      range: null,
    })
    expect(parseSpec('@cerberus/panda-preset', 'jsr:1.9.0')).toEqual({
      package: '@cerberus/panda-preset',
      range: '1.9.0',
    })
    expect(parseSpec('preset', 'jsr:@cerberus/panda-preset@^1.9')).toEqual({
      package: '@cerberus/panda-preset',
      range: '^1.9',
    })
    expect(parseSpec('a', '^1.9.0')).toEqual({ package: 'a', range: '^1.9.0' })
    for (const spec of ['workspace:*', 'file:../a', 'github:a/b', 'a/b']) {
      expect(parseSpec('a', spec)).toEqual({ package: 'a', range: null })
    }
  })
})

describe('cerberusId', () => {
  test('knows each Cerberus package under its npm, JSR and alias names', () => {
    expect(cerberusId('@cerberus-design/react')).toBe('react')
    expect(cerberusId('@cerberus/data-grid')).toBe('data-grid')
    expect(cerberusId('@jsr/cerberus__panda-preset')).toBe('panda-preset')
    expect(cerberusId('@cerberus/preset-acheron-theme')).toBe(
      'preset-acheron-theme',
    )
    expect(cerberusId('@cerberus-design/codemod')).toBeNull()
    expect(cerberusId('react')).toBeNull()
  })
})

describe('resolveDependency', () => {
  test('without sources, reads the spec alone', () => {
    expect(
      dep('@cerberus/react', 'npm:@cerberus-design/react@^1.9.0'),
    ).toMatchObject({
      package: '@cerberus-design/react',
      version: '^1.9.0',
      major: 1,
      cerberus: 'react',
    })
    // Still Cerberus by its name, with no version
    expect(dep('@cerberus/react', 'catalog:')).toMatchObject({
      catalog: 'default',
      resolved: null,
      major: null,
      cerberus: 'react',
    })
    expect(dep('left-pad', 'workspace:*')).toMatchObject({
      major: null,
      cerberus: null,
    })
  })

  test('a catalog spec resolves through its catalog', () => {
    const catalogs = {
      file: 'pnpm-workspace.yaml',
      format: 'yaml' as const,
      entries: { ds: { ui: 'npm:@cerberus-design/data-grid@1.9.0' } },
    }
    expect(
      resolveDependency('ui', 'catalog:ds', 'dependencies', { catalogs }),
    ).toMatchObject({
      catalog: 'ds',
      resolved: 'npm:@cerberus-design/data-grid@1.9.0',
      major: 1,
      cerberus: 'data-grid',
    })
  })

  test('node_modules settles the version and whether it is Cerberus', () => {
    const installed = (name: string) =>
      name === 'ui'
        ? { name: '@cerberus-design/react', version: '1.9.2' }
        : null
    expect(
      resolveDependency('ui', 'workspace:*', 'dependencies', { installed }),
    ).toMatchObject({
      package: '@cerberus-design/react',
      version: '1.9.2',
      installed: '1.9.2',
      major: 1,
      cerberus: 'react',
    })
    // A spec with a version doesn't read node_modules
    expect(
      resolveDependency('@cerberus/react', '^2.0.0', 'dependencies', {
        installed,
      }),
    ).not.toHaveProperty('installed')
    // Nothing installed: still unknown
    expect(
      resolveDependency('@cerberus/react', 'catalog:x', 'dependencies', {
        installed,
      }),
    ).toMatchObject({ installed: null, major: null })
  })

  test('the Cerberus major version comes from React, else the Data Grid', () => {
    const list = (deps: Record<string, string>) =>
      Object.entries(deps).map(([name, spec]) => dep(name, spec))
    expect(
      cerberusMajorOf(
        list({ '@cerberus/data-grid': '^1.9', '@cerberus-design/react': '^2' }),
      ),
    ).toBe(2)
    expect(cerberusMajorOf(list({ '@cerberus/data-grid': '^1.9' }))).toBe(1)
    expect(cerberusMajorOf(list({ react: '^19' }))).toBeNull()
  })
})

describe('catalogs', () => {
  test('reads pnpm block mappings, with quotes and comments', () => {
    expect(
      parseYamlCatalogs(`# top
packages:
  - apps/*

catalog:
  react: ^19 # pinned
  "@scope/a": 'npm:@scope/b@1'

catalogs:
  # the design system
  cerberus:
    '@cerberus/react': npm:@cerberus-design/react@1.9.0
    hash: "a#b"
  pandacss:
    '@pandacss/dev': 1.12.1
onlyBuiltDependencies:
  - esbuild
`),
    ).toEqual({
      default: { react: '^19', '@scope/a': 'npm:@scope/b@1' },
      cerberus: {
        '@cerberus/react': 'npm:@cerberus-design/react@1.9.0',
        hash: 'a#b',
      },
      pandacss: { '@pandacss/dev': '1.12.1' },
    })
    expect(parseYamlCatalogs('packages:\n  - a\n')).toEqual({})
    // Names that would reach Object.prototype are skipped
    const unsafe = parseYamlCatalogs(
      "catalog:\n  __proto__: x\ncatalogs:\n  __proto__:\n    polluted: yes\n  ok:\n    constructor: y\n    a: '1'\n",
    )
    expect({ ...unsafe }).toEqual({ ok: { a: '1' } })
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  test('finds the nearest file that defines catalogs: pnpm, Yarn, Bun', () => {
    write('pnpm-workspace.yaml', 'packages:\n  - apps/*\n')
    expect(findCatalogs(at('apps/web'))).toBeNull()

    write('.yarnrc.yml', 'catalog:\n  react: ^19\n')
    expect(findCatalogs(at('apps/web'))).toEqual({
      file: at('.yarnrc.yml'),
      format: 'yaml',
      entries: { default: { react: '^19' } },
    })

    write('apps/package.json', {
      catalog: { a: '1' },
      workspaces: {
        packages: ['web'],
        catalog: { b: '2' },
        catalogs: { ui: { c: '3', n: 4 }, bad: 'x' },
      },
      catalogs: JSON.parse(
        '{"ui": {"d": "4", "__proto__": "x"}, "__proto__": {"polluted": "yes"}}',
      ),
    })
    expect(findCatalogs(at('apps/web'))).toEqual({
      file: at('apps/package.json'),
      format: 'json',
      entries: { default: { a: '1', b: '2' }, ui: { d: '4', c: '3' } },
    })
  })
})

describe('the project', () => {
  test('the package manager comes from the lockfile, else packageManager', () => {
    write('package.json', { packageManager: 'yarn@4.5.0' })
    expect(detectPackageManager(at('apps/web'))).toBe('yarn')
    write('apps/web/bun.lock', '')
    expect(detectPackageManager(at('apps/web'))).toBe('bun')
    write('package.json', { packageManager: 'corepack-thing@1' })
    expect(detectPackageManager(dir)).toBe('npm')
  })

  test('installedPackage reads node_modules up from a folder', () => {
    write('node_modules/@cerberus/react/package.json', {
      name: '@cerberus-design/react',
      version: '1.9.0',
    })
    write('node_modules/nameless/package.json', { version: '1.0.0' })
    write('node_modules/broken/package.json', { name: 'broken' })
    expect(installedPackage(at('apps/web'), '@cerberus/react')).toEqual({
      name: '@cerberus-design/react',
      version: '1.9.0',
    })
    expect(installedPackage(dir, 'nameless')).toEqual({
      name: 'nameless',
      version: '1.0.0',
    })
    expect(installedPackage(dir, 'broken')).toBeNull()
  })

  test('readProject resolves the nearest package.json', () => {
    write('pnpm-lock.yaml', '')
    write(
      'pnpm-workspace.yaml',
      "catalogs:\n  cerberus:\n    '@cerberus/react': npm:@cerberus-design/react@1.9.0\n",
    )
    write('apps/web/package.json', {
      dependencies: { '@cerberus/react': 'catalog:cerberus', b: 7 },
    })
    write('apps/broken/package.json', '{')
    expect(readProject(at('apps/web/src'))).toMatchObject({
      packageManager: 'pnpm',
      catalogs: { file: '../../pnpm-workspace.yaml' },
      dependencies: [{ name: '@cerberus/react', major: 1 }],
    })
    expect(readProject(at('apps/broken'))).toMatchObject({
      catalogs: null,
      dependencies: [],
    })
  })

  test('the preflight resolves the version through the catalog', () => {
    write(
      'pnpm-workspace.yaml',
      "catalog:\n  '@cerberus/react': npm:@cerberus-design/react@1.9.0\n",
    )
    write('apps/web/package.json', {
      dependencies: { '@cerberus/react': 'catalog:' },
    })
    expect(cerberusPackage(at('apps/web'))).toEqual({
      name: '@cerberus/react',
      version: '1.9.0',
      installed: false,
      status: 'supported',
    })
  })
})

describe('designSystemFor', () => {
  test('takes a resolved list too', () => {
    const list: Dependency[] = [
      dep('@cerberus/data-grid', 'jsr:1.9.0'),
      dep('@cerberus/react', 'jsr:1.9.0'),
    ]
    expect(designSystemFor(list)).toBe('@cerberus/data-grid')
    expect(designSystemFor({ '@cerberus/react': '^1.9.0' })).toBe(
      '@cerberus/react',
    )
  })
})

/** A project, as `readProject` reads it. */
function project(files: Record<string, string | object>, cwd = '.') {
  for (const [file, content] of Object.entries(files)) write(file, content)
  return readProject(at(cwd))
}

describe('the install step', () => {
  test('pnpm and catalogs: the catalog entries to set, then pnpm install', () => {
    const step = installStep(
      project(
        {
          'pnpm-lock.yaml': '',
          'pnpm-workspace.yaml': `catalog:
  '@pandacss/preset-base': 1.12.1
catalogs:
  cerberus:
    '@cerberus/data-grid': npm:@cerberus-design/data-grid@1.9.0
    '@cerberus/panda-preset': jsr:1.9.0
    '@cerberus/preset-acheron-theme': jsr:@cerberus/preset-acheron-theme@1.9.0
    '@cerberus/react': npm:@cerberus-design/react@1.9.0
    '@cerberus/signals': npm:@cerberus-design/signals@1.9.0
  pandacss:
    '@pandacss/dev': 1.12.1
`,
          'apps/admin/package.json': {
            dependencies: {
              '@cerberus/data-grid': 'catalog:cerberus',
              '@cerberus/panda-preset': 'catalog:cerberus',
              '@cerberus/preset-acheron-theme': 'catalog:cerberus',
              '@cerberus/react': 'catalog:cerberus',
              '@cerberus/signals': 'catalog:cerberus',
              'left-pad': 'catalog:cerberus',
              shared: 'workspace:*',
            },
            devDependencies: {
              '@pandacss/dev': 'catalog:pandacss',
              '@pandacss/preset-base': 'catalog:',
            },
          },
        },
        'apps/admin',
      ),
    )
    expect(step).toEqual({
      title:
        'Upgrade the packages (Panda CSS v2 needs Node 22 or newer): set these entries in the cerberus catalog, the pandacss catalog and the default catalog in ../../pnpm-workspace.yaml, then install. Merge the allowBuilds entries into any the file already has. Panda v2 adds @parcel/watcher, whose build script pnpm blocks until allowBuilds allows it.',
      command: 'pnpm install',
      snippet: `catalog:
  '@pandacss/preset-base': ^2
catalogs:
  cerberus:
    '@cerberus/data-grid': npm:@cerberus-design/data-grid@${RANGE}
    '@cerberus/panda-preset': jsr:${RANGE}
    '@cerberus/preset-acheron-theme': jsr:@cerberus/preset-acheron-theme@${RANGE}
    '@cerberus/react': npm:@cerberus-design/react@${RANGE}
    '@cerberus/signals': npm:@cerberus-design/signals@${RANGE}
  pandacss:
    '@pandacss/dev': ^2
allowBuilds:
  '@parcel/watcher': true`,
    })
  })

  test('npm and aliases: one command, under the names the app uses', () => {
    const step = installStep(
      project({
        'package-lock.json': '{}',
        'package.json': {
          dependencies: {
            '@cerberus/react': 'npm:@cerberus-design/react@^1.9.0',
            '@cerberus-design/data-grid': '^1.9.0',
            '@cerberus/signals': 'jsr:^1.9.0',
            '@cerberus/panda-preset': 'npm:@jsr/cerberus__panda-preset@^1.9.0',
          },
          devDependencies: { '@pandacss/dev': '^1.12.1' },
        },
      }),
    )
    expect(step).toEqual({
      title: 'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).',
      command: `npm install @cerberus/react@npm:@cerberus-design/react@${RANGE} @cerberus-design/data-grid@${RANGE} @cerberus/signals@npm:@cerberus-design/signals@${RANGE} @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@${RANGE} && npm install -D @pandacss/dev@^2`,
    })
  })

  test('plain npm, and no project at all', () => {
    expect(
      installStep(
        project({ 'package.json': { dependencies: { react: '^19' } } }),
      ),
    ).toEqual({
      title: 'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).',
      command: INSTALL_COMMAND,
    })
    expect(installStep(null).command).toBe(INSTALL_COMMAND)
  })

  test('a catalog spec with no catalog file is installed directly', () => {
    expect(
      installStep(
        project({
          'yarn.lock': '',
          'package.json': {
            dependencies: { '@cerberus/react': 'catalog:' },
            devDependencies: { '@pandacss/dev': 'catalog:' },
          },
        }),
      ).command,
    ).toBe(
      `yarn add @cerberus/react@npm:@cerberus-design/react@${RANGE} && yarn add -D @pandacss/dev@^2`,
    )
  })

  test('Bun catalogs: JSON entries, and a direct dependency alongside', () => {
    const step = installStep(
      project({
        'bun.lock': '',
        'package.json': {
          workspaces: {
            packages: ['apps/*'],
            catalog: { '@cerberus-design/react': '^1.9.0' },
            catalogs: { grid: { '@cerberus-design/data-grid': '^1.9.0' } },
          },
          dependencies: {
            '@cerberus-design/react': 'catalog:',
            '@cerberus-design/data-grid': 'catalog:grid',
          },
          devDependencies: { '@pandacss/dev': '^1.12.1' },
        },
      }),
    )
    expect(step).toEqual({
      title:
        'Upgrade the packages (Panda CSS v2 needs Node 22 or newer): set these entries in the default catalog and the grid catalog in package.json, then install.',
      command: 'bun add -D @pandacss/dev@^2',
      snippet: JSON.stringify(
        {
          catalog: { '@cerberus-design/react': RANGE },
          catalogs: { grid: { '@cerberus-design/data-grid': RANGE } },
        },
        null,
        2,
      ),
    })
  })

  test('upgradeSpec keeps the shape of a non-Cerberus spec', () => {
    expect(upgradeSpec(dep('@pandacss/dev', 'npm:@pandacss/dev@1'))).toBe(
      'npm:@pandacss/dev@^2',
    )
    expect(upgradeSpec(dep('@cerberus-design/react', '1.9.0'), '^2.1')).toBe(
      '^2.1',
    )
  })

  test('the run and the summary carry it', () => {
    write('pnpm-lock.yaml', '')
    write(
      'pnpm-workspace.yaml',
      "catalog:\n  '@cerberus/react': 1.9.0\n  '@pandacss/dev': 1.12.1\n",
    )
    write('package.json', {
      dependencies: { '@cerberus/react': 'catalog:' },
      devDependencies: { '@pandacss/dev': 'catalog:' },
    })
    const file = write('src/a.ts', 'export {}\n')
    const result = runTransforms({
      files: [file],
      transforms: TRANSFORM_GROUPS.v2,
      cwd: dir,
      write: false,
    })
    const install = nextSteps({ dryRun: true, project: result.project }).find(
      (step) => step.id === 'install',
    )
    expect(install?.command).toBe('pnpm install')
    // The entries to set print before the command that installs them
    expect(
      formatSummary(result, { dryRun: true, transforms: TRANSFORM_GROUPS.v2 }),
    ).toContain(
      `then install. Merge the allowBuilds entries into any the file already has. Panda v2 adds @parcel/watcher, whose build script pnpm blocks until allowBuilds allows it.\n    catalog:\n      '@cerberus/react': npm:@cerberus-design/react@${RANGE}\n      '@pandacss/dev': ^2\n    allowBuilds:\n      '@parcel/watcher': true\n    pnpm install\n`,
    )
  })
})

// #2936: a canary codemod is run to try a canary. A prerelease never matches
// `^2`, and pnpm holds back packages published in the last day.
describe('the install step from a canary codemod', () => {
  const CANARY = '2.1.0-next.1797870361697.2fdc1d9'
  const ADMIN = {
    'pnpm-lock.yaml': '',
    'pnpm-workspace.yaml': `catalog:
  '@pandacss/preset-base': 1.12.1
catalogs:
  cerberus:
    '@cerberus/data-grid': npm:@cerberus-design/data-grid@1.9.0
    '@cerberus/panda-preset': jsr:1.9.0
    '@cerberus/preset-acheron-theme': jsr:@cerberus/preset-acheron-theme@1.9.0
    '@cerberus/react': npm:@cerberus-design/react@1.9.0
  pandacss:
    '@pandacss/dev': 1.12.1
minimumReleaseAgeExclude:
  - '@next/env@16.2.11'
`,
    'apps/admin/package.json': {
      dependencies: {
        '@cerberus/data-grid': 'catalog:cerberus',
        '@cerberus/panda-preset': 'catalog:cerberus',
        '@cerberus/preset-acheron-theme': 'catalog:cerberus',
        '@cerberus/react': 'catalog:cerberus',
      },
      devDependencies: {
        '@pandacss/dev': 'catalog:pandacss',
        '@pandacss/preset-base': 'catalog:',
      },
    },
  }

  test('only a prerelease is pinned', () => {
    expect(isPrerelease(CANARY)).toBe(true)
    expect(isPrerelease('2.1.0')).toBe(false)
    expect(cerberusRange(CANARY)).toBe(CANARY)
    expect(cerberusRange('2.1.0')).toBe('^2.1.0')
    expect(cerberusRange('2.0.0-rc.1')).toBe('2.0.0-rc.1')
  })

  test('pnpm catalogs: npm and JSR entries pinned, Panda at ^2, and minimumReleaseAgeExclude', () => {
    const step = installStep(project(ADMIN, 'apps/admin'), CANARY)
    expect(step).toEqual({
      title: `Upgrade the packages (Panda CSS v2 needs Node 22 or newer): set these entries in the cerberus catalog, the pandacss catalog and the default catalog in ../../pnpm-workspace.yaml, then install. Merge the allowBuilds and minimumReleaseAgeExclude entries into any the file already has. Panda v2 adds @parcel/watcher, whose build script pnpm blocks until allowBuilds allows it; ${CANARY} is a canary, and pnpm holds back packages published in the last day (minimumReleaseAge). pnpm 10 ignores minimumReleaseAgeExclude for jsr: specs, so the JSR packages install under their npm names (npm:@jsr/…).`,
      command: 'pnpm install',
      // #2945: the JSR entries move from jsr: to their npm names, which the
      // exclude covers on every pnpm
      snippet: `catalog:
  '@pandacss/preset-base': ^2
catalogs:
  cerberus:
    '@cerberus/data-grid': npm:@cerberus-design/data-grid@${CANARY}
    '@cerberus/panda-preset': npm:@jsr/cerberus__panda-preset@${CANARY}
    '@cerberus/preset-acheron-theme': npm:@jsr/cerberus__preset-acheron-theme@${CANARY}
    '@cerberus/react': npm:@cerberus-design/react@${CANARY}
  pandacss:
    '@pandacss/dev': ^2
${RELEASE_AGE_SNIPPET}
${ALLOW_BUILDS_SNIPPET}`,
    })
    expect(RELEASE_AGE_SNIPPET).toBe(
      "minimumReleaseAgeExclude:\n  - '@cerberus-design/*'\n  - '@jsr/cerberus__*'",
    )
  })

  test('pnpm without catalogs: exact versions in the command, and the exclude list to add', () => {
    const step = installStep(
      project({
        'pnpm-lock.yaml': '',
        'package.json': {
          dependencies: {
            '@cerberus-design/react': '^1.9.0',
            '@cerberus/panda-preset': 'jsr:^1.9.0',
          },
          devDependencies: { '@pandacss/dev': '^1.12.1' },
        },
      }),
      CANARY,
    )
    expect(step).toEqual({
      title: `Upgrade the packages (Panda CSS v2 needs Node 22 or newer). First add these settings to pnpm-workspace.yaml at your workspace root (create the file if there's none), merged into any allowBuilds and minimumReleaseAgeExclude it already has. Panda v2 adds @parcel/watcher, whose build script pnpm blocks until allowBuilds allows it; ${CANARY} is a canary, and pnpm holds back packages published in the last day (minimumReleaseAge). pnpm 10 ignores minimumReleaseAgeExclude for jsr: specs, so the JSR packages install under their npm names (npm:@jsr/…).`,
      command: `pnpm add @cerberus-design/react@${CANARY} @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@${CANARY} && pnpm add -D @pandacss/dev@^2`,
      snippet: `${RELEASE_AGE_SNIPPET}\n${ALLOW_BUILDS_SNIPPET}`,
    })
  })

  test('npm and aliases: pinned, with no pnpm setting', () => {
    const step = installStep(
      project({
        'package-lock.json': '{}',
        'package.json': {
          dependencies: {
            '@cerberus/react': 'npm:@cerberus-design/react@^1.9.0',
            '@cerberus/panda-preset': 'npm:@jsr/cerberus__panda-preset@^1.9.0',
          },
          devDependencies: { '@pandacss/dev': '^1.12.1' },
        },
      }),
      CANARY,
    )
    expect(step).toEqual({
      title: 'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).',
      command: `npm install @cerberus/react@npm:@cerberus-design/react@${CANARY} @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@${CANARY} && npm install -D @pandacss/dev@^2`,
    })
  })

  test('Bun catalogs: pinned JSON entries', () => {
    const step = installStep(
      project({
        'bun.lock': '',
        'package.json': {
          workspaces: {
            packages: ['apps/*'],
            catalog: { '@cerberus-design/react': '^1.9.0' },
          },
          dependencies: { '@cerberus-design/react': 'catalog:' },
          devDependencies: { '@pandacss/dev': '^1.12.1' },
        },
      }),
      CANARY,
    )
    expect(step.snippet).toBe(
      JSON.stringify(
        { catalog: { '@cerberus-design/react': CANARY } },
        null,
        2,
      ),
    )
    expect(step.command).toBe('bun add -D @pandacss/dev@^2')
  })

  test('no project: the default command, pinned', () => {
    expect(installStep(null, CANARY).command).toBe(
      `npm install @cerberus-design/react@${CANARY} && npm install -D @pandacss/dev@^2`,
    )
    expect(installCommand()).toBe(INSTALL_COMMAND)
  })

  test('a stable codemod asks for at least its own version, and adds nothing for pnpm', () => {
    const step = installStep(project(ADMIN, 'apps/admin'), '2.1.0')
    expect(step.snippet).not.toContain('minimumReleaseAgeExclude')
    expect(step.snippet).toContain(
      "'@cerberus/react': npm:@cerberus-design/react@^2.1.0",
    )
  })

  test('the report pins it to the version it was built with', () => {
    write('pnpm-lock.yaml', '')
    write('package.json', {
      dependencies: { '@cerberus-design/react': '^1.9.0' },
    })
    const file = write('src/a.ts', 'export {}\n')
    const result = runTransforms({
      files: [file],
      transforms: TRANSFORM_GROUPS.v2,
      cwd: dir,
      write: false,
    })
    const report = buildReport(
      result,
      { target: 'v2', transforms: [], dryRun: true, paths: ['.'] },
      CANARY,
    )
    const install = report.nextSteps.find((step) => step.id === 'install')
    expect(install?.command).toBe(
      `pnpm add @cerberus-design/react@${CANARY} && pnpm add -D @pandacss/dev@^2`,
    )
    expect(install?.snippet).toBe(
      `${RELEASE_AGE_SNIPPET}\n${ALLOW_BUILDS_SNIPPET}`,
    )
    expect(
      nextSteps({ dryRun: true, project: result.project, version: CANARY }),
    ).toEqual(report.nextSteps)
  })
})

// #2945: every printed variant, so the steps work as printed. pnpm 10 skips
// minimumReleaseAgeExclude for `jsr:` specs, and pnpm 11+ fails the install
// until @parcel/watcher (a Panda v2 dependency) is allowed to build.
describe('the install step on each package manager (#2945)', () => {
  const CANARY = '2.1.0-next.1797890823403.a432471'
  const BUILDS_NOTE =
    'Panda v2 adds @parcel/watcher, whose build script pnpm blocks until allowBuilds allows it'
  const AGE_NOTE = `${CANARY} is a canary, and pnpm holds back packages published in the last day (minimumReleaseAge)`
  const JSR_NOTE =
    'pnpm 10 ignores minimumReleaseAgeExclude for jsr: specs, so the JSR packages install under their npm names (npm:@jsr/…).'
  const single = (lock: string, deps: Record<string, string>) => ({
    [lock]: lock === 'package-lock.json' ? '{}' : '',
    'package.json': {
      dependencies: deps,
      devDependencies: { '@pandacss/dev': '^1.12.3' },
    },
  })
  const JSR_APP = {
    '@cerberus-design/react': '^1.9.0',
    '@cerberus/panda-preset': 'jsr:^1.9.0',
  }
  const NPM_JSR_APP = {
    '@cerberus-design/react': '^1.9.0',
    '@cerberus/panda-preset': 'npm:@jsr/cerberus__panda-preset@^1.9.0',
  }

  test('npm, stable and canary: the command alone', () => {
    const app = single('package-lock.json', NPM_JSR_APP)
    expect(installStep(project(app), '2.0.0')).toEqual({
      title: 'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).',
      command:
        'npm install @cerberus-design/react@^2.0.0 @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@^2.0.0 && npm install -D @pandacss/dev@^2',
    })
    expect(installStep(project(app), CANARY)).toEqual({
      title: 'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).',
      command: `npm install @cerberus-design/react@${CANARY} @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@${CANARY} && npm install -D @pandacss/dev@^2`,
    })
  })

  test('pnpm, one package, stable: allowBuilds first, jsr: kept', () => {
    expect(
      installStep(project(single('pnpm-lock.yaml', JSR_APP)), '2.0.0'),
    ).toEqual({
      title: `Upgrade the packages (Panda CSS v2 needs Node 22 or newer). First add these settings to pnpm-workspace.yaml at your workspace root (create the file if there's none), merged into any allowBuilds it already has. ${BUILDS_NOTE}.`,
      command:
        'pnpm add @cerberus-design/react@^2.0.0 @cerberus/panda-preset@jsr:^2.0.0 && pnpm add -D @pandacss/dev@^2',
      snippet: ALLOW_BUILDS_SNIPPET,
    })
  })

  test('pnpm, one package, canary with a jsr: spec: its npm name, and why', () => {
    expect(
      installStep(project(single('pnpm-lock.yaml', JSR_APP)), CANARY),
    ).toEqual({
      title: `Upgrade the packages (Panda CSS v2 needs Node 22 or newer). First add these settings to pnpm-workspace.yaml at your workspace root (create the file if there's none), merged into any allowBuilds and minimumReleaseAgeExclude it already has. ${BUILDS_NOTE}; ${AGE_NOTE}. ${JSR_NOTE}`,
      command: `pnpm add @cerberus-design/react@${CANARY} @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@${CANARY} && pnpm add -D @pandacss/dev@^2`,
      snippet: `${RELEASE_AGE_SNIPPET}\n${ALLOW_BUILDS_SNIPPET}`,
    })
  })

  test('pnpm, one package, canary with an npm:@jsr spec: kept, no JSR note', () => {
    expect(
      installStep(project(single('pnpm-lock.yaml', NPM_JSR_APP)), CANARY),
    ).toEqual({
      title: `Upgrade the packages (Panda CSS v2 needs Node 22 or newer). First add these settings to pnpm-workspace.yaml at your workspace root (create the file if there's none), merged into any allowBuilds and minimumReleaseAgeExclude it already has. ${BUILDS_NOTE}; ${AGE_NOTE}.`,
      command: `pnpm add @cerberus-design/react@${CANARY} @cerberus/panda-preset@npm:@jsr/cerberus__panda-preset@${CANARY} && pnpm add -D @pandacss/dev@^2`,
      snippet: `${RELEASE_AGE_SNIPPET}\n${ALLOW_BUILDS_SNIPPET}`,
    })
  })

  test('pnpm with and without minimumReleaseAge: the same step (pnpm 11 sets it by default)', () => {
    const without = installStep(
      project(single('pnpm-lock.yaml', JSR_APP)),
      CANARY,
    )
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir)
    const withAge = installStep(
      project({
        ...single('pnpm-lock.yaml', JSR_APP),
        'pnpm-workspace.yaml':
          "minimumReleaseAge: 1440\nminimumReleaseAgeExclude:\n  - 'left-pad'\n",
      }),
      CANARY,
    )
    expect(withAge).toEqual(without)
    expect(withAge.snippet).toContain(RELEASE_AGE_SNIPPET)
  })

  test('pnpm catalogs, stable: entries at its version, jsr: kept, and allowBuilds', () => {
    const step = installStep(
      project(
        {
          'pnpm-lock.yaml': '',
          'pnpm-workspace.yaml': `packages:
  - apps/*
catalogs:
  cerberus:
    '@cerberus-design/react': 1.9.0
    '@cerberus/panda-preset': jsr:1.9.0
  pandacss:
    '@pandacss/dev': 1.12.3
`,
          'apps/web/package.json': {
            dependencies: {
              '@cerberus-design/react': 'catalog:cerberus',
              '@cerberus/panda-preset': 'catalog:cerberus',
            },
            devDependencies: { '@pandacss/dev': 'catalog:pandacss' },
          },
        },
        'apps/web',
      ),
      '2.0.0',
    )
    expect(step).toEqual({
      title: `Upgrade the packages (Panda CSS v2 needs Node 22 or newer): set these entries in the cerberus catalog and the pandacss catalog in ../../pnpm-workspace.yaml, then install. Merge the allowBuilds entries into any the file already has. ${BUILDS_NOTE}.`,
      command: 'pnpm install',
      snippet: `catalogs:
  cerberus:
    '@cerberus-design/react': ^2.0.0
    '@cerberus/panda-preset': jsr:^2.0.0
  pandacss:
    '@pandacss/dev': ^2
${ALLOW_BUILDS_SNIPPET}`,
    })
  })

  test('Yarn and Bun, canary: jsr: specs stay, no pnpm settings', () => {
    for (const lock of ['yarn.lock', 'bun.lock']) {
      rmSync(dir, { recursive: true, force: true })
      mkdirSync(dir)
      const step = installStep(project(single(lock, JSR_APP)), CANARY)
      expect(step.snippet).toBeUndefined()
      expect(step.command).toContain(`@cerberus/panda-preset@jsr:${CANARY}`)
    }
  })

  test('upgradeSpec names a JSR package on npm only when asked', () => {
    const preset = dep('@cerberus/panda-preset', 'jsr:1.9.0')
    const theme = dep('theme', 'jsr:@cerberus/preset-elysium-theme@1.9.0')
    expect(upgradeSpec(preset, '2.1.0-x')).toBe('jsr:2.1.0-x')
    expect(upgradeSpec(preset, '2.1.0-x', { jsrAsNpm: true })).toBe(
      'npm:@jsr/cerberus__panda-preset@2.1.0-x',
    )
    expect(upgradeSpec(theme, '2.1.0-x', { jsrAsNpm: true })).toBe(
      'npm:@jsr/cerberus__preset-elysium-theme@2.1.0-x',
    )
    // Not a JSR spec: unchanged
    expect(
      upgradeSpec(dep('@cerberus-design/react', '1.9.0'), '2.1.0-x', {
        jsrAsNpm: true,
      }),
    ).toBe('2.1.0-x')
  })
})

// #2945: a second run, after the upgrade, has no install or alias step left
describe('a run with no edits on a project already on v2', () => {
  const installedAt = (name: string, version: string) =>
    write(`node_modules/${name}/package.json`, { name, version })
  const app = (react: string, panda: string) => {
    write('package-lock.json', '{}')
    write('package.json', {
      dependencies: {
        '@cerberus-design/react': react,
        '@cerberus/panda-preset': `npm:@jsr/cerberus__panda-preset@${react}`,
      },
      devDependencies: { '@pandacss/dev': panda },
    })
    return readProject(dir)!
  }
  const ids = (options: Parameters<typeof nextSteps>[0]) =>
    nextSteps(options).map((step) => step.id)

  test('v2 in package.json and node_modules: no install or alias step', () => {
    installedAt('@cerberus-design/react', '2.0.0')
    installedAt('@cerberus/panda-preset', '2.0.0')
    installedAt('@pandacss/dev', '2.8.0')
    const v2 = app('^2', '^2')
    expect(onV2(v2)).toBe(true)
    expect(ids({ dryRun: false, project: v2, edits: 0 })).toEqual([
      'format',
      'codegen',
      'decisions',
      'changed-behavior',
      'build',
    ])
    // A run that changed something still lists them
    expect(ids({ dryRun: false, project: v2, edits: 2 })).toContain('install')
    // So does a caller that doesn't say
    expect(ids({ dryRun: false, project: v2 })).toContain('aliases')
  })

  test('v2 in package.json but v1 or nothing in node_modules: still listed', () => {
    installedAt('@cerberus-design/react', '1.9.0')
    installedAt('@cerberus/panda-preset', '2.0.0')
    installedAt('@pandacss/dev', '2.8.0')
    const project = app('^2', '^2')
    expect(onV2(project)).toBe(false)
    expect(ids({ dryRun: false, project, edits: 0 })).toContain('install')
    rmSync(at('node_modules'), { recursive: true, force: true })
    expect(onV2(readProject(dir)!)).toBe(false)
  })

  test('v1 in package.json: still listed', () => {
    installedAt('@cerberus-design/react', '2.0.0')
    installedAt('@cerberus/panda-preset', '2.0.0')
    installedAt('@pandacss/dev', '2.8.0')
    expect(onV2(app('^2', '^1.12.3'))).toBe(false)
    expect(onV2(app('^1.9.0', '^2'))).toBe(false)
  })

  test('a project with no Cerberus at all is not on v2', () => {
    write('package.json', { dependencies: { react: '^19' } })
    expect(onV2(readProject(dir)!)).toBe(false)
  })
})

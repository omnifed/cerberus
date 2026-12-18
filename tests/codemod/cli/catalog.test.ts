/**
 * Canary run 3 (#2903 follow-up): an app in a pnpm monorepo asks for
 * Cerberus through a catalog (`"@cerberus/react": "catalog:cerberus"`), so
 * its `package.json` holds no version. `cerberusMajor` and `designSystemFor`
 * read only that `package.json`, so:
 *
 * - every v1 object member with no other evidence in its file is flagged
 *   `v1-object-unknown` instead of rewritten (32 flags on the production
 *   app), and
 * - `designSystem` is set to `@cerberus-design/react`, a name the app doesn't
 *   install (it installs `@cerberus/react` and `@cerberus/data-grid`).
 *
 * The version is resolvable two ways: the workspace catalog, and the version
 * installed in `node_modules` (which `preflight.ts` already reads).
 */
import { TRANSFORM_GROUPS, runTransforms } from '@cerberus-design/codemod'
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

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

const CAROUSEL = `import { Carousel } from '@cerberus/react'

export const Badges = () => (
  <Carousel.Root slideCount={3} showIndicators>
    <Carousel.ItemGroup />
  </Carousel.Root>
)
`
const TABLE = `import { Table } from '@cerberus/react'

export const Users = () => <Table.Root sticky>rows</Table.Root>
`
const PANDA = `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'

export default createCerberusConfig({
  include: ['./src/**/*.tsx'],
  presets: [createCerberusPreset()],
})
`

/** A pnpm monorepo whose app takes Cerberus from a catalog. */
function monorepo(spec: string) {
  write(
    'pnpm-workspace.yaml',
    `packages:
  - apps/admin

catalog:
  '@cerberus/react': npm:@cerberus-design/react@1.9.0
  '@cerberus/data-grid': npm:@cerberus-design/data-grid@1.9.0

catalogs:
  cerberus:
    '@cerberus/react': npm:@cerberus-design/react@1.9.0
    '@cerberus/data-grid': npm:@cerberus-design/data-grid@1.9.0
`,
  )
  write(
    'apps/admin/package.json',
    JSON.stringify({
      dependencies: {
        '@cerberus/react': spec,
        '@cerberus/data-grid': spec,
      },
    }),
  )
  return [
    write('apps/admin/src/badges.tsx', CAROUSEL),
    write('apps/admin/src/users.tsx', TABLE),
    write('apps/admin/panda.config.ts', PANDA),
  ]
}

function run(files: string[]) {
  const result = runTransforms({
    files,
    transforms: TRANSFORM_GROUPS.v2,
    cwd: path.join(dir, 'apps/admin'),
    write: true,
  })
  return {
    flags: result.flags.map((f) => `${f.file}:${f.line} ${f.rule}`),
    read: (file: string) => readFileSync(path.join(dir, file), 'utf8'),
  }
}

function expectV1(result: ReturnType<typeof run>) {
  expect(result.flags).toEqual([])
  expect(result.read('apps/admin/src/badges.tsx')).toContain(
    '<Carousel.El slideCount={3} showIndicators>',
  )
  expect(result.read('apps/admin/src/users.tsx')).toContain(
    '<Table sticky>rows</Table>',
  )
  // The app installs the Data Grid (which includes React) under its alias
  expect(result.read('apps/admin/panda.config.ts')).toContain(
    "designSystem: '@cerberus/data-grid'",
  )
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-catalog-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('Cerberus from a pnpm catalog', () => {
  test('a named catalog (catalog:cerberus) resolves to Cerberus 1', () => {
    expectV1(run(monorepo('catalog:cerberus')))
  })

  test('the default catalog (catalog:) resolves to Cerberus 1', () => {
    expectV1(run(monorepo('catalog:')))
  })

  test('an unresolvable spec falls back to the version in node_modules', () => {
    const files = monorepo('catalog:missing')
    for (const name of ['react', 'data-grid']) {
      write(
        `apps/admin/node_modules/@cerberus/${name}/package.json`,
        JSON.stringify({
          name: `@cerberus-design/${name}`,
          version: '1.9.0',
        }),
      )
    }
    expectV1(run(files))
  })
})

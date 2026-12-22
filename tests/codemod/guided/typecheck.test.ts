/** v1's own type errors, for a TypeScript with and without a JS API. */
import {
  parseTsc,
  typeCheck,
  typeHint,
  typeSummary,
} from '@cerberus-design/codemod'
import { afterEach, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { tempApp, type App } from './utils'

const TYPESCRIPT = path.join(
  import.meta.dir,
  '../../../node_modules/typescript/package.json',
)
let app: App
afterEach(() => app.remove())

const mirrors = () =>
  readdirSync(tmpdir()).filter((name) => name.startsWith('cerberus-v1-'))

/** An app in a monorepo whose `typescript` has only a `tsc`, as TypeScript 7. */
function cliOnly() {
  app = tempApp()
  const real = path.dirname(TYPESCRIPT)
  app.write('node_modules/typescript/package.json', '{"main":"index.js"}')
  app.write('node_modules/typescript/index.js', 'exports.version = "7.0.0"')
  app.write('node_modules/.bin/.keep', '')
  symlinkSync(
    path.join(real, 'bin/tsc'),
    path.join(app.dir, 'node_modules/.bin/tsc'),
  )
  app.write('node_modules/lib/index.d.ts', 'export declare const n: number')
  app.write('.gitignore', 'node_modules\ngenerated\n.env\n')
  app.write('.env', 'SECRET=1')
  app.write(
    'apps/web/tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        module: 'esnext',
        moduleResolution: 'bundler',
        strict: true,
        types: [],
      },
      include: ['src'],
    }),
  )
  app.write('apps/web/generated/types.d.ts', 'export type G = string')
  app.write(
    'apps/web/src/a.ts',
    `import { n } from 'lib'\nimport type { G } from '../generated/types'\nexport const a: G = n\n`,
  )
  execFileSync('git', ['init', '-q'], { cwd: app.dir })
  return path.join(app.dir, 'apps/web')
}

test('checks other contents than the files on disk, and touches neither', async () => {
  const cwd = cliOnly()
  const before = mirrors()
  const file = path.join(cwd, 'src/a.ts')
  const ok = `import { n } from 'lib'\nexport const a: number = n\nexport const b: string = n\n`
  expect(await typeCheck(cwd, new Map([[file, ok]]))).toEqual({
    errors: [
      {
        file: 'src/a.ts',
        line: 3,
        code: 'TS2322',
        message: "Type 'number' is not assignable to type 'string'.",
      },
    ],
  })
  // On disk, the error is on line 3 too, but of another export
  expect(app.read('apps/web/src/a.ts')).toContain('a: G = n')
  expect(mirrors()).toEqual(before)
  expect(existsSync(path.join(app.dir, 'node_modules/lib/index.d.ts'))).toBe(
    true,
  )
  expect(lstatSync(path.join(cwd, 'generated')).isDirectory()).toBe(true)
}, 30_000)

test('the check on disk leaves a committed .tsbuildinfo alone', async () => {
  const cwd = cliOnly()
  app.write(
    'apps/web/tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        incremental: true,
        tsBuildInfoFile: './web.tsbuildinfo',
        noEmit: true,
        module: 'esnext',
        moduleResolution: 'bundler',
        types: [],
      },
      include: ['src'],
    }),
  )
  const result = await typeCheck(cwd)
  expect('errors' in result && result.errors).toHaveLength(1)
  expect(existsSync(path.join(cwd, 'web.tsbuildinfo'))).toBe(false)
}, 30_000)

test('an unknown prop is named, not buried in the type of every prop', () => {
  const [unknown, other] = parseTsc(
    `src/a.tsx(3,5): error TS2769: No overload matches this call.
  The last overload gave the following error.
    Type '{ disabled: boolean; }' is not assignable to type 'IntrinsicAttributes & TagProps'.
      Property 'disabled' does not exist on type 'IntrinsicAttributes & CardProps'. Did you mean '_disabled'?
src/b.tsx(9,1): error TS2322: Type 'string' is not assignable to type 'string[]'.
`,
    '/app',
  )
  expect(typeSummary(unknown)).toBe('v2 has no “disabled” prop here')
  expect(typeHint(unknown)).toContain('delete it')
  expect(other).toEqual({
    file: expect.stringMatching(/src\/b\.tsx$/),
    line: 9,
    code: 'TS2322',
    message: "Type 'string' is not assignable to type 'string[]'.",
  })
  expect(typeSummary(other)).toBe(other.message)
})

test('only the indented lines right after an error belong to it', () => {
  const [first, second, ...rest] = parseTsc(
    'src/a (b).tsx(3,5): error TS1: One.\r\n  Why.\r\n    The cause.\r\n' +
      'Found 2 errors.\n  not part of it\nsrc/b.tsx(1,1): error TS2: Two.\n',
    '/app',
  )
  expect(first).toMatchObject({
    line: 3,
    message: 'One.',
    detail: 'The cause.',
  })
  expect(first.file).toEndWith('src/a (b).tsx')
  expect(second).toMatchObject({ code: 'TS2', message: 'Two.' })
  expect(second.detail).toBeUndefined()
  expect(rest).toEqual([])
  const start = performance.now()
  parseTsc(`!(9,9): error TS9: \n${'\t\t\n'.repeat(100_000)}`, '/app')
  expect(performance.now() - start).toBeLessThan(2000)
})

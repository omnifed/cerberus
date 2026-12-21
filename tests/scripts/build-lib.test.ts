import { afterAll, describe, expect, test } from 'bun:test'
import { $, Glob } from 'bun'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  findDeclarationProblems,
  findOutputProblems,
  hasUseClientDirective,
  markStyledSystemPackage,
  placeUseClientDirective,
} from 'scripts/src/build-lib.ts'

const REPO = path.resolve(import.meta.dir, '../..')

describe('hasUseClientDirective', () => {
  test('finds the directive as the first statement', () => {
    expect(hasUseClientDirective("'use client'\n\nimport x from 'x'")).toBe(
      true,
    )
    expect(hasUseClientDirective('"use client";\nexport {}')).toBe(true)
  })

  test('skips leading comments', () => {
    expect(
      hasUseClientDirective("// file header\n/* license */\n'use client'\n"),
    ).toBe(true)
  })

  test('ignores a directive after other statements', () => {
    expect(hasUseClientDirective("import x from 'x'\n'use client'\n")).toBe(
      false,
    )
  })

  test('ignores the directive inside a comment', () => {
    expect(hasUseClientDirective(" * 'use client'\nexport const a = 1")).toBe(
      false,
    )
    expect(
      hasUseClientDirective(
        "/**\n * @example\n * 'use client'\n */\nexport {}",
      ),
    ).toBe(false)
  })
})

describe('hasUseClientDirective performance', () => {
  test('runs in linear time on repeated comment delimiters', () => {
    const start = performance.now()
    expect(hasUseClientDirective(`/*${'*//*'.repeat(50_000)}x`)).toBe(false)
    expect(
      hasUseClientDirective(`${'/* c */'.repeat(50_000)}'use client'`),
    ).toBe(true)
    expect(performance.now() - start).toBeLessThan(1000)
  })
})

describe('placeUseClientDirective', () => {
  // What Bun emits for a source that starts with 'use client'
  const bunOutput = [
    '// src/components/dialog/primitives.ts',
    'import { Dialog } from "@ark-ui/react/dialog";',
    '"use client";',
    'var x = Dialog;',
    '',
  ].join('\n')

  test('moves the directive to the first line of a client module', () => {
    const next = placeUseClientDirective(bunOutput, true)
    expect(next.startsWith("'use client';\n// src/components")).toBe(true)
    expect(next.match(/use client/g)).toHaveLength(1)
  })

  test('removes the directive from a server module', () => {
    const next = placeUseClientDirective(bunOutput, false)
    expect(next).not.toContain('use client')
    expect(next).toContain('var x = Dialog;')
  })

  test('adds the directive once when the output has none', () => {
    const next = placeUseClientDirective('export const a = 1;\n', true)
    expect(next).toBe("'use client';\nexport const a = 1;\n")
  })
})

describe('findOutputProblems', () => {
  test('passes valid client and server modules', () => {
    expect(
      findOutputProblems(
        '\'use client\';\nimport { jsx } from "react/jsx-runtime";\n',
        true,
      ),
    ).toEqual([])
    expect(findOutputProblems('export const a = 1;\n', false)).toEqual([])
  })

  test('flags the development JSX runtime', () => {
    expect(
      findOutputProblems(
        'import { jsxDEV } from "react/jsx-dev-runtime";\n',
        false,
      ),
    ).toEqual(['uses the development JSX runtime (react/jsx-dev-runtime)'])
  })

  test('flags a misplaced directive in a client module', () => {
    expect(
      findOutputProblems('import x from "x";\n"use client";\n', true),
    ).toEqual(["'use client' is not the first statement"])
  })

  test('flags a directive in a server module', () => {
    expect(findOutputProblems("'use client';\nexport {}\n", false)).toEqual([
      "has 'use client' but its source does not",
    ])
  })
})

describe('findDeclarationProblems', () => {
  const outDir = '/pkg/dist'
  const file = '/pkg/dist/components/dialog/api.d.ts'

  test('passes bare and in-dist relative specifiers', () => {
    const source = [
      "import { DialogEl } from './dialog';",
      "export type { X } from '../../types';",
      'Root: import("styled-system/jsx").SlotRecipeRootProviderComponent;',
      "import type { JSX } from 'react';",
    ].join('\n')
    expect(findDeclarationProblems(source, file, outDir)).toEqual([])
  })

  test('flags a relative styled-system specifier once per specifier', () => {
    const source = [
      'Root: import("../../../styled-system/jsx").A<import("../../../styled-system/recipes").DialogRecipe>;',
      'Trigger: import("../../../styled-system/jsx").B;',
    ].join('\n')
    expect(findDeclarationProblems(source, file, outDir)).toEqual([
      "imports '../../../styled-system/jsx', which isn't published: it must be the bare 'styled-system/jsx'",
      "imports '../../../styled-system/recipes', which isn't published: it must be the bare 'styled-system/recipes'",
    ])
  })

  test('flags any other specifier that leaves dist', () => {
    expect(
      findDeclarationProblems("export * from '../../../src/x';", file, outDir),
    ).toEqual(["imports '../../../src/x', which is outside dist"])
  })
})

// A package laid out like packages/react: `api.ts` re-exports a part whose
// type tsc infers from styled-system, which `api.ts` doesn't import itself.
describe('declarations of a package with a generated styled-system', () => {
  const dirs: string[] = []
  afterAll(() =>
    Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))),
  )

  async function emit(marked: boolean) {
    const root = await mkdtemp(path.join(tmpdir(), 'build-lib-'))
    dirs.push(root)
    const files: Record<string, string> = {
      'package.json': '{ "name": "fixture", "type": "module" }',
      'tsconfig.build.json': JSON.stringify({
        extends: path.join(REPO, 'tsconfig.base.json'),
        include: ['src'],
        compilerOptions: {
          paths: { 'styled-system/*': ['./styled-system/*'] },
          types: [],
          noEmit: false,
          emitDeclarationOnly: true,
          noCheck: true,
          declaration: true,
          composite: false,
          incremental: false,
          rootDir: 'src',
          outDir: 'dist',
        },
      }),
      'styled-system/jsx/index.d.ts':
        'export type PartComponent<R> = (props: { recipe?: R }) => null\n' +
        'export declare function part<R>(recipe: R): PartComponent<R>\n',
      'styled-system/recipes/index.d.ts':
        'export type DialogRecipe = { size: "sm" | "md" }\n',
      'src/components/dialog/primitives.ts': [
        "import { part } from 'styled-system/jsx'",
        "import type { DialogRecipe } from 'styled-system/recipes'",
        'export const DialogRoot = part({} as DialogRecipe)',
        '',
      ].join('\n'),
      'src/components/dialog/api.ts': [
        "import { DialogRoot } from './primitives'",
        'export const Dialog = { Root: DialogRoot }',
        '',
      ].join('\n'),
    }
    for (const [name, content] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(root, name)), { recursive: true })
      await writeFile(path.join(root, name), content)
    }
    if (marked) expect(await markStyledSystemPackage(root)).toBe(true)
    await $`${path.join(REPO, 'node_modules/.bin/tsc')} --project tsconfig.build.json`
      .cwd(root)
      .quiet()
    const out = path.join(root, 'dist')
    const api = path.join(out, 'components/dialog/api.d.ts')
    const source = await readFile(api, 'utf8')
    return {
      root,
      source,
      problems: findDeclarationProblems(source, api, out),
    }
  }

  test('without the marker, tsc writes the relative path (the #2931 bug)', async () => {
    const { source, problems } = await emit(false)
    expect(source).toContain('import("../../../styled-system/jsx")')
    expect(problems).toHaveLength(2)
  })

  test('with the marker, tsc writes the bare styled-system specifier', async () => {
    const { root, source, problems } = await emit(true)
    expect(source).toContain('import("styled-system/jsx").PartComponent')
    expect(source).toContain('import("styled-system/recipes").DialogRecipe')
    expect(problems).toEqual([])
    // The generated `.js` must stay ES modules under the new package.json.
    const marker = JSON.parse(
      await readFile(path.join(root, 'styled-system/package.json'), 'utf8'),
    )
    expect(marker.type).toBe('module')
  })

  test('is skipped for a package without styled-system', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'build-lib-'))
    dirs.push(root)
    expect(await markStyledSystemPackage(root)).toBe(false)
    expect(existsSync(path.join(root, 'styled-system'))).toBe(false)
  })
})

// Catches a stale or hand-built dist locally; the build itself throws on these.
describe.each(['react', 'data-grid', 'signals'])(
  'published typings of %s',
  (name) => {
    const dist = path.join(REPO, 'packages', name, 'dist')
    test.skipIf(!existsSync(dist))(
      'import nothing outside dist by a relative path',
      async () => {
        const problems: string[] = []
        for (const rel of new Glob('**/*.d.{ts,cts}').scanSync({ cwd: dist })) {
          const file = path.join(dist, rel)
          const source = await readFile(file, 'utf8')
          for (const p of findDeclarationProblems(source, file, dist)) {
            problems.push(`${rel}: ${p}`)
          }
        }
        expect(problems).toEqual([])
      },
    )
  },
)

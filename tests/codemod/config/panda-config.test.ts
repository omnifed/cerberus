/**
 * `context.panda`: the Panda config that generates a file's `styled-system`,
 * read statically and as the run leaves it.
 */
import {
  TRANSFORM_GROUPS,
  nextSteps,
  pandaConfigReader,
  readPandaSettings,
  rewrittenPaths,
  runTransforms,
  searchStart,
  styling,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { applyTransform } from '../utils/run-transform'

const read = (source: string, file = 'panda.config.ts') =>
  readPandaSettings(source, file)

const DEFAULTS = {
  jsxFactory: 'styled',
  outExtension: 'js',
  outdir: 'styled-system',
}
const UNKNOWN = { jsxFactory: null, outExtension: null, outdir: null }

describe('readPandaSettings', () => {
  test('uses the v2 defaults for keys the config leaves out', () => {
    expect(
      read(
        `import { createCerberusConfig } from '@cerberus/panda-preset'\nexport default createCerberusConfig({ include: [] })\n`,
      ),
    ).toEqual(DEFAULTS)
    expect(
      read(
        `import { defineConfig as d } from '@pandacss/dev'\nexport default d()\n`,
      ),
    ).toEqual(DEFAULTS)
  })

  test('reads literal values, the last one winning', () => {
    expect(
      read(
        `import { defineConfig } from '@pandacss/dev'\nexport default defineConfig({ jsxFactory: 'panda', outExtension: \`mjs\`, outdir: 'src/styled-system', 'jsxFactory': 'cerberus' } satisfies object)\n`,
      ),
    ).toEqual({
      jsxFactory: 'cerberus',
      outExtension: 'mjs',
      outdir: 'src/styled-system',
    })
  })

  test('follows a config held in a variable, and plain objects', () => {
    expect(
      read(
        `const config = { outExtension: 'mjs' } as const\nexport default config\n`,
      ),
    ).toEqual({ ...DEFAULTS, outExtension: 'mjs' })
  })

  test('reads CommonJS configs', () => {
    expect(
      read(
        `const { defineConfig } = require('@pandacss/dev')\nmodule.exports = defineConfig({ jsxFactory: 'cerberus' })\n`,
        'panda.config.cjs',
      ),
    ).toEqual({ ...DEFAULTS, jsxFactory: 'cerberus' })
    expect(
      read(`module['exports'] = { outdir: 'out' }\n`, 'panda.config.cjs'),
    ).toEqual({ ...DEFAULTS, outdir: 'out' })
  })

  test('a spread, computed key or non-literal after a key makes it unknown', () => {
    expect(
      read(
        `import { defineConfig } from '@pandacss/dev'\nimport base from './base'\nexport default defineConfig({ jsxFactory: 'styled', ...base })\n`,
      ),
    ).toEqual(UNKNOWN)
    expect(
      read(`export default { outdir: 'x', [key]: 'y', outExtension: 'mjs' }\n`),
    ).toEqual({ jsxFactory: null, outExtension: 'mjs', outdir: null })
    expect(read(`export default { jsxFactory: name }\n`)).toEqual({
      ...DEFAULTS,
      jsxFactory: null,
    })
    // A spread before the key doesn't hide it
    expect(read(`export default { ...base, jsxFactory: 'styled' }\n`)).toEqual({
      ...UNKNOWN,
      jsxFactory: 'styled',
    })
  })

  test('configs it cannot follow are unknown', () => {
    for (const source of [
      `export default makeConfig({ jsxFactory: 'styled' })\n`,
      `import { other } from '@pandacss/dev'\nexport default other({})\n`,
      `export default config\n`,
      `const config = a\nconst config2 = config\nexport default config2\n`,
      `const a = b\nconst b = a\nexport default a\n`,
      `const x = 1\n`,
      `export default (`,
    ]) {
      expect(read(source)).toEqual(UNKNOWN)
    }
  })
})

describe('searchStart', () => {
  const file = '/app/src/pages/a.tsx'
  test('starts at the file for bare and aliased specifiers', () => {
    expect(searchStart(file)).toBe('/app/src/pages')
    expect(searchStart(file, 'styled-system/jsx')).toBe('/app/src/pages')
    expect(searchStart(file, '@/styled-system/jsx')).toBe('/app/src/pages')
    expect(searchStart(file, 'not-a-path')).toBe('/app/src/pages')
  })
  test('starts at the folder that holds a relative styled-system', () => {
    expect(searchStart(file, '../../styled-system/jsx')).toBe('/app')
    expect(searchStart(file, './styled-system/css/index.mjs')).toBe(
      '/app/src/pages',
    )
    expect(searchStart(file, '/abs/ui/styled-system/jsx')).toBe('/abs/ui')
  })
  test('a package is not the app: no search', () => {
    expect(searchStart(file, '@acme/ui/styled-system/jsx')).toBeNull()
  })
})

describe('the panda config in a run', () => {
  let dir: string
  const write = (file: string, content: string) => {
    const full = path.join(dir, file)
    mkdirSync(path.dirname(full), { recursive: true })
    writeFileSync(full, content)
    return full
  }
  beforeEach(() => {
    dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'codemod-panda-')))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  const V1_CONFIG = `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'\n\nexport default createCerberusConfig({\n  presets: [createCerberusPreset()],\n  jsxFactory: 'cerberus',\n})\n`
  const LINK = `import { cerberus } from 'styled-system/jsx'\nexport const Link = () => <cerberus.a />\n`

  test('a config the run rewrites is read after v2/config: the factory is renamed', () => {
    const config = write('panda.config.ts', V1_CONFIG)
    const link = write('src/link.tsx', LINK)
    const result = runTransforms({
      files: [config, link],
      transforms: TRANSFORM_GROUPS.v2,
      cwd: dir,
      write: true,
    })
    expect(result.errors).toEqual([])
    expect(readFileSync(link, 'utf8')).toContain(
      `import { styled } from 'styled-system/jsx'`,
    )
    expect(readFileSync(config, 'utf8')).not.toContain('jsxFactory')
  })

  test('a config outside the run keeps jsxFactory: the import is flagged', () => {
    write('panda.config.ts', V1_CONFIG)
    const link = write('src/link.tsx', LINK)
    const result = runTransforms({
      files: [link],
      transforms: TRANSFORM_GROUPS.v2,
      cwd: path.join(dir, 'src'),
      write: false,
    })
    expect(result.flags.map((f) => f.message)).toEqual([
      "../panda.config.ts sets jsxFactory: 'cerberus', so styled-system/jsx keeps exporting cerberus. v2 uses styled: remove jsxFactory from the config, then rename cerberus to styled.",
    ])
    expect(result.changed[0].after).toContain(
      `import { cerberus } from 'styled-system/jsx'`,
    )
  })

  test('a styled-system from another package, or no config, is flagged', () => {
    const app = write(
      'apps/web/src/a.tsx',
      `import { cerberus } from '@acme/ui/styled-system/jsx'\nimport { css } from '../../../packages/ui/styled-system/css/index.mjs'\nexport const A = () => <cerberus.a className={css({})} />\n`,
    )
    write(
      'packages/ui/panda.config.mjs',
      `export default { outExtension: 'mjs' }\n`,
    )
    const result = runTransforms({
      files: [app],
      transforms: [styling],
      cwd: dir,
      write: false,
    })
    // The relative path reaches packages/ui's config, which keeps .mjs
    expect(result.flags.map((f) => f.message.split(',')[0])).toEqual([
      "cerberus from styled-system is styled in v2 once the Panda config sets jsxFactory: 'styled' (the default)",
    ])
    expect(result.flags[0].message).toContain(
      'the codemod found no panda.config that generates @acme/ui/styled-system/jsx',
    )
    // Only the TODO: the import and the .mjs path stay
    expect(result.edits).toEqual([])
  })

  test('a config that names a styled-system path reads itself as it is', () => {
    const config = write(
      'panda.config.mjs',
      `export default { outExtension: 'mjs', include: ['./styled-system/jsx/index.mjs'] }\n`,
    )
    const result = runTransforms({
      files: [config],
      transforms: [styling],
      cwd: dir,
      write: false,
    })
    expect(result).toMatchObject({ changed: [], flags: [], errors: [] })
  })

  test('the reader caches, and an unreadable config is unknown', () => {
    const app = write('src/a.tsx', '')
    mkdirSync(path.join(dir, 'panda.config.ts'))
    const panda = pandaConfigReader({ cwd: dir })
    const first = panda(app, 'styled-system/jsx')
    expect(first).toEqual({ file: 'panda.config.ts', ...UNKNOWN })
    expect(panda(app)).toBe(first as any)
  })

  test('transforms see no config when the run gives none', () => {
    const { flags } = applyTransform(styling, LINK, 'src/a.tsx', {}, null)
    expect(flags[0].message).toContain('found no panda.config')
  })
})

describe('the codegen step', () => {
  const edit = (from: string, transform = 'v2/styling') => ({
    transform,
    file: 'next.config.mjs',
    line: 1,
    from,
    to: from.replace(/\.mjs$/, '.js'),
  })
  const codegen = (paths?: number) =>
    nextSteps({ dryRun: false, paths }).find((s) => s.id === 'codegen')?.title

  test('counts the styled-system paths the run moved to .js', () => {
    expect(
      rewrittenPaths([
        edit('./styled-system/css/index.mjs'),
        edit('_darkMode'),
        edit('x.mjs', 'v2/imports'),
      ]),
    ).toBe(1)
  })

  test('says the moved paths resolve only after codegen', () => {
    expect(codegen()).toBe('Regenerate styled-system.')
    expect(codegen(1)).toContain('the path the codemod moved')
    expect(codegen(3)).toContain('the 3 paths the codemod moved')
  })
})

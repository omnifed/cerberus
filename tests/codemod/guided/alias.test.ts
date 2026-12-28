/** The `styled-system/*` alias in tsconfig.json, added without losing anything. */
import {
  addAlias,
  STYLED_SYSTEM_FOLDERS,
  aliasLooks,
  styledSystemFolder,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { tempApp, type App } from './utils'

const added = (source: string, folder = 'styled-system') => {
  const edit = addAlias(source, folder)
  if (!('source' in edit)) throw new Error(JSON.stringify(edit))
  // Comments and trailing commas are fine in a tsconfig: parse it leniently
  const bare = edit.source
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/,(\s*[}\]])/g, '$1')
  return { source: edit.source, json: JSON.parse(bare) }
}
const ALIAS = { 'styled-system/*': ['./styled-system/*'] }

describe('addAlias', () => {
  test('creates paths, first in compilerOptions', () => {
    const { json } = added(
      '{\n  "compilerOptions": {\n    // strict\n    "strict": true\n  }\n}\n',
    )
    expect(json.compilerOptions).toEqual({ paths: ALIAS, strict: true })
  })

  test('adds to paths, and keeps the comments', () => {
    const { source, json } = added(
      '{\n  "compilerOptions": {\n    "paths": {\n      // ours\n      "@/*": ["./src/*"]\n    }\n  }\n}\n',
    )
    expect(json.compilerOptions.paths).toEqual({ ...ALIAS, '@/*': ['./src/*'] })
    expect(source).toContain('// ours')
  })

  test('empty and one-line objects', () => {
    expect(added('{"compilerOptions":{}}').json.compilerOptions.paths).toEqual(
      ALIAS,
    )
    expect(
      added('{ "compilerOptions": { "paths": {} } }').json.compilerOptions,
    ).toEqual({ paths: ALIAS })
    expect(
      added('{ "compilerOptions": { "strict": true } }').json.compilerOptions,
    ).toEqual({ paths: ALIAS, strict: true })
  })

  test('leaves what it could break to a person', () => {
    expect(
      addAlias(
        '{ "compilerOptions": { "paths": { "styled-system/*": [] } } }',
        's',
      ),
    ).toEqual({ found: true })
    // A commented-out alias isn't one
    expect(
      'source' in
        addAlias('{ "compilerOptions": {\n// "styled-system/*"\n} }', 's'),
    ).toBe(true)
    expect(
      addAlias('{ "extends": "./b", "compilerOptions": {} }', 's'),
    ).toHaveProperty('unsure')
    expect(
      addAlias('{ "compilerOptions": { "baseUrl": "src" } }', 's'),
    ).toHaveProperty('unsure')
    expect(addAlias('{}', 's')).toHaveProperty('unsure')
  })
})

describe('the app around it', () => {
  let app: App
  beforeEach(() => {
    app = tempApp()
  })
  afterEach(() => app.remove())

  test('reads the folder from the Panda config', () => {
    expect(styledSystemFolder(app.dir)).toBe('styled-system')
    app.write('panda.config.ts', "export default { outdir: './src/styles/' }\n")
    expect(styledSystemFolder(app.dir)).toBe('src/styles')
  })

  test('points at a bundler config without the alias', () => {
    expect(aliasLooks(app.dir)).toEqual([])
    app.write('next.config.ts', 'export default {}\n')
    expect(aliasLooks(app.dir).map((look) => look.file)).toEqual([
      'next.config.ts',
    ])
    app.write('next.config.ts', "export default { a: 'styled-system' }\n")
    expect(aliasLooks(app.dir)).toEqual([])
  })

  const look = (file: string, source: string) => {
    app.write(file, source)
    return aliasLooks(app.dir).map(({ line, text }) => ({ line, text }))
  }
  const COMPLETE = STYLED_SYSTEM_FOLDERS.map(
    (f) => `'styled-system/${f}': './styled-system/${f}/index.js',`,
  )

  test.each([
    `turbopack: { resolveAlias: { 'styled-system/*': './styled-system/*' } }`,
    `turbopack: { resolveAlias: { ${COMPLETE.join(' ')} } }`,
    `webpack(c) { c.resolve.alias['styled-system'] = path.resolve('styled-system'); return c }`,
    `webpack: { alias: { 'styled-system': path.resolve('styled-system') } }`,
  ])('says nothing about an alias that works: %s', (config) => {
    expect(look('next.config.ts', `export default { ${config} }\n`)).toEqual([])
  })

  test('points at a Turbopack alias without its /*', () => {
    const [found, ...rest] = look(
      'next.config.ts',
      "export default {\n  turbopack: {\n    resolveAlias: { 'styled-system': './styled-system' },\n  },\n}\n",
    )
    expect(rest).toEqual([])
    expect(found.line).toBe(3)
    expect(found.text).toContain('reads this styled-system alias as one file')
  })

  test('names the folders that single aliases leave out', () => {
    const [found] = look(
      'next.config.mjs',
      `export default {\n  ${COMPLETE.filter((l) => !l.includes('factory')).join('\n  ')}\n}\n`,
    )
    expect(found.line).toBe(2)
    expect(found.text).toStartWith(
      'These aliases leave out styled-system/jsx/factory, so',
    )
  })

  test('reads Vite’s list form and webpack assignments', () => {
    const [vite] = look(
      'vite.config.ts',
      "export default { resolve: { alias: [{ find: 'styled-system/jsx', replacement: jsx }] } }\n",
    )
    expect(vite.text).toContain('leave out styled-system/css,')
    app.remove()
    app = tempApp()
    const [webpack] = look(
      'next.config.ts',
      "config.resolve.alias['styled-system/css'] = css\n",
    )
    expect(webpack.text).toContain('leave out styled-system/jsx,')
  })
})

test('comments never count, and strings that look like them do', () => {
  // The alias is only in comments: it still has to be added
  const source = `{
  // "styled-system/*": ["./old/*"]
  /* "paths": { "styled-system/*": [] }
     "extends": "./x" */
  "compilerOptions": { "outDir": "a\\\\", "x": "http://b/*c" }
}
`
  const edit = addAlias(source, 'styled-system')
  expect('source' in edit && edit.source).toContain(
    '"styled-system/*": ["./styled-system/*"]',
  )
  expect(addAlias('{ "a": "//", "styled-system/*": [] }', 'x')).toEqual({
    found: true,
  })
})

test('a broken config takes no time', () => {
  const start = performance.now()
  for (const source of [
    '"' + '\\"'.repeat(200_000),
    '/*' + 'a/*'.repeat(100_000),
  ])
    expect(addAlias(source, 'x')).toHaveProperty('unsure')
  expect(performance.now() - start).toBeLessThan(2000)
})

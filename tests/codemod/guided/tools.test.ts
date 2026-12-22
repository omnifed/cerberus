/** The person's own tools: their formatter, their editor, this codemod. */
import {
  codemodCommand,
  editorCommand,
  findFormatter,
  formatCommands,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { chmodSync } from 'node:fs'
import path from 'node:path'
import { tempApp, type App } from './utils'

let app: App
beforeEach(() => {
  app = tempApp()
})
afterEach(() => app.remove())

describe('the formatter', () => {
  test('is the one configured and installed', () => {
    expect(findFormatter(app.dir)).toBeNull()
    app.write('biome.json', '{}')
    // Configured, not installed
    expect(findFormatter(app.dir)).toBeNull()
    app.write('node_modules/.bin/biome', '')
    expect(findFormatter(app.dir)?.name).toBe('Biome')
  })

  test('a "prettier" key in package.json counts', () => {
    app.write('package.json', '{"prettier":{}}')
    app.write('node_modules/.bin/prettier', '')
    expect(findFormatter(app.dir)?.name).toBe('Prettier')
  })

  test('long file lists are split', () => {
    const formatter = { name: 'X', argv: ['x'] }
    expect(formatCommands(formatter, ['a', 'b', 'c'], 2)).toEqual([
      ['x', 'a', 'b'],
      ['x', 'c'],
    ])
    expect(formatCommands(formatter, [])).toEqual([])
  })
})

describe('the editor', () => {
  const open = (env: Record<string, string>) =>
    editorCommand('/a b.tsx', 7, env, 'darwin')

  test('opens at the line, without waiting', () => {
    expect(open({ EDITOR: 'code --wait' })).toEqual({
      argv: ['code', '-g', '/a b.tsx:7'],
      terminal: false,
    })
    expect(open({ EDITOR: 'vim', VISUAL: 'webstorm' })?.argv).toEqual([
      'webstorm',
      '--line',
      '7',
      '/a b.tsx',
    ])
  })

  test('a terminal editor takes the screen', () => {
    expect(open({ EDITOR: 'nvim' })).toEqual({
      argv: ['nvim', '+7', '/a b.tsx'],
      terminal: true,
    })
  })

  test('without a setting it looks on PATH', () => {
    expect(open({ PATH: app.dir })).toBeNull()
    app.write('zed', '')
    chmodSync(path.join(app.dir, 'zed'), 0o755)
    expect(open({ PATH: app.dir })?.argv).toEqual(['zed', '/a b.tsx:7'])
  })
})

test('codemodCommand runs the same code again', () => {
  expect(
    codemodCommand('2.1.0', ['node', '/x/node_modules/.bin/cerberus-codemod']),
  ).toBe('npx @cerberus-design/codemod@2.1.0')
  expect(
    codemodCommand('2.1.0', [
      '/bin/bun',
      '/my repo/packages/codemod/src/bin.ts',
    ]),
  ).toBe("/bin/bun '/my repo/packages/codemod/src/bin.ts'")
})

import {
  CONDITION_RENAMES,
  FONT_VARIABLES,
  STYLED_SYSTEM_FOLDERS,
  styledName,
  styling,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describeFixtures } from '../utils/fixtures'
import { applyTransform } from '../utils/run-transform'

describeFixtures(styling, import.meta.dir)

describe('v2/styling', () => {
  test('reads JS, TS, CSS, SCSS and HTML', () => {
    for (const file of ['a.tsx', 'a.mjs', 'a.css', 'a.scss', 'a.html']) {
      expect(styling.accepts(file)).toBe(true)
    }
    expect(styling.accepts('a.d.ts')).toBe(false)
    expect(styling.accepts('a.md')).toBe(false)
  })

  test('renames every v1 condition and font variable', () => {
    expect(CONDITION_RENAMES).toEqual({
      _cerberusTheme: '_themeCerberus',
      _acheronTheme: '_themeAcheron',
      _elysiumTheme: '_themeElysium',
      _oceanusTheme: '_themeOceanus',
      _lightMode: '_light',
      _darkMode: '_dark',
      _systemMode: '_system',
    })
    expect(FONT_VARIABLES).toEqual({
      '--font-poppins': '--font-body',
      '--font-recursive': '--font-mono',
    })
  })

  test('styledName follows the factory rename', () => {
    expect(styledName('cerberus')).toBe('styled')
    expect(styledName('HTMLCerberusProps')).toBe('HTMLStyledProps')
    expect(styledName('CerberusComponent')).toBe('StyledComponent')
    expect(styledName('Cerberus')).toBe('Styled')
    expect(styledName('css')).toBeUndefined()
  })

  test('records CSS edits on the line they were on', () => {
    const { edits } = applyTransform(
      styling,
      'a {}\n\nb { font: var(--font-poppins) }\n[data-color-mode=dark] c {}\n',
      'src/a.css',
    )
    expect(edits.map((e) => `${e.line}: ${e.from} → ${e.to}`)).toEqual([
      '3: --font-poppins → --font-body',
      '4: [data-color-mode=dark] → .dark',
    ])
  })

  test('renames font variables in escaped strings and keeps cooked text', () => {
    const { output } = applyTransform(
      styling,
      "const a = 'it\\'s var(--font-poppins)'\nconst b = `\\u0041 var(--font-recursive)`\n",
      'src/a.ts',
    )
    expect(output).toBe(
      "const a = 'it\\'s var(--font-body)'\nconst b = `\\u0041 var(--font-mono)`\n",
    )
  })
})

test('the alias rule knows every styled-system folder v2 imports', () => {
  const packages = path.resolve(import.meta.dir, '../../../packages')
  const imported = new Set<string>()
  for (const name of ['react', 'data-grid', 'signals']) {
    const src = path.join(packages, name, 'src')
    for (const file of readdirSync(src, {
      recursive: true,
      encoding: 'utf8',
    })) {
      if (!/\.tsx?$/.test(file)) continue
      const source = readFileSync(path.join(src, file), 'utf8')
      // Types leave no import in dist
      for (const [, folder] of source.matchAll(
        /^(?!import type|export type).*from 'styled-system\/([\w/-]+)'/gm,
      )) {
        if (folder !== 'types') imported.add(folder)
      }
    }
  }
  expect([...imported].sort()).toEqual([...STYLED_SYSTEM_FOLDERS].sort())
})

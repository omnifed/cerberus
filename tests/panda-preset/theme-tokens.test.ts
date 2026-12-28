import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { createNodeDriver } from '@pandacss/dev/node'
import { createCascade, type ColorScheme } from '../test-utils/cascade'

// #2976: Panda doesn't fail on a reference to a token that doesn't exist. It
// writes the token's name into the CSS, `colors.acheron.brand.20`, and the
// browser drops every style that uses it. The values come from Figma, so these
// check all of them in the CSS that Panda really generates.

const THEMES = ['cerberus', 'acheron', 'elysium', 'oceanus'] as const
const MODES = ['light', 'dark', 'system'] as const
const SCHEMES: ColorScheme[] = ['light', 'dark']

const PAGES = THEMES.flatMap((theme) =>
  MODES.flatMap((mode) =>
    SCHEMES.map((scheme): [string, string, ColorScheme] => [
      theme,
      mode,
      scheme,
    ]),
  ),
)

const COLOR = '--cerberus-colors-'
const VALID_COLOR =
  /^(#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(rgb|hsl)a?\([\d\s.,%/]+\)|transparent|currentcolor|white|black)$/i

// Inside `tests`, so the config file resolves the packages
const root = mkdtempSync(join(import.meta.dir, '.tmp-theme-tokens-'))
let css = ''

beforeAll(async () => {
  await Bun.write(
    join(root, 'panda.config.ts'),
    `import { createCerberusConfig } from '@cerberus/panda-preset'
import { presetAcheronTheme } from '@cerberus/preset-acheron-theme'
import { presetElysiumTheme } from '@cerberus/preset-elysium-theme'
import { presetOceanusTheme } from '@cerberus/preset-oceanus-theme'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',
  presets: [presetAcheronTheme, presetElysiumTheme, presetOceanusTheme],
  include: [],
  staticCss: { themes: ['cerberus'] },
})
`,
  )
  css = (await createNodeDriver({ cwd: root })).cssgen().css
})

const html = document.documentElement

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
  html.classList.remove(...MODES)
  delete html.dataset.pandaTheme
})

/** Every custom property on a whole page in this theme and mode. */
function pageVariables(
  theme: string,
  mode: string,
  scheme: ColorScheme,
): Map<string, string> {
  html.classList.remove(...MODES)
  html.classList.add(mode)
  html.dataset.pandaTheme = theme
  return new Map(createCascade(css, 'tokens', scheme).variables(html))
}

describe('generated theme tokens', () => {
  test.each(PAGES)(
    'every color is valid in %s, %s mode, OS %s',
    (theme, mode, scheme) => {
      const colors = [...pageVariables(theme, mode, scheme)].filter(([name]) =>
        name.startsWith(COLOR),
      )

      // An empty list would pass
      expect(colors.length).toBeGreaterThan(200)
      expect(colors.filter(([, value]) => !VALID_COLOR.test(value))).toEqual([])
    },
  )

  test('no token of any kind keeps a reference that Panda could not resolve', () => {
    const declarations = [...css.matchAll(/(--cerberus-[\w-]+):\s*([^;]+);/g)]
    const defined = new Set(declarations.map(([, name]) => name))
    const unresolved = declarations.flatMap(([, name, value]) => {
      const isName = /[{}]|\btoken\(|(^|[\s(,])[a-z][a-zA-Z]*\.[a-z]/.test(
        value,
      )
      const isMissing = [...value.matchAll(/var\((--cerberus-[\w-]+)\)/g)].some(
        ([, reference]) => !defined.has(reference),
      )
      return isName || isMissing ? [`${name}: ${value}`] : []
    })

    expect(declarations.length).toBeGreaterThan(1000)
    expect([...new Set(unresolved)]).toEqual([])
  })
})

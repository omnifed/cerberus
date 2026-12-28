import { afterAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createNodeDriver } from '@pandacss/dev/node'

// #2962: Panda merges the root config last, so what createCerberusConfig
// returns replaces the staticCss of any preset it couldn't read up front. Only
// Panda's own resolution shows that, so these load a real config file and read
// the CSS that `panda cssgen` writes.

// Inside `tests`, so the config file resolves @cerberus/panda-preset
const root = mkdtempSync(join(import.meta.dir, '.tmp-config-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const HELPERS = `
import { createCerberusConfig } from '@cerberus/panda-preset'

const preset = (name, value, theme = name) => ({
  name,
  themes: { [theme]: { tokens: { colors: { mark: { value } } } } },
  staticCss: {
    themes: [theme],
    css: [{ properties: { opacity: [value] } }],
  },
})
const alpha = preset('alpha', '0.37')
const beta = preset('beta', '0.41')
const nested = { name: 'outer', presets: [alpha] }
`

let count = 0

async function generate(options: string) {
  const cwd = join(root, String(count++))
  await Bun.write(
    join(cwd, 'panda.config.ts'),
    `${HELPERS}\nexport default createCerberusConfig({ include: [], ${options} })\n`,
  )
  writeFileSync(
    join(cwd, 'alpha-preset.ts'),
    `${HELPERS}\nexport default alpha\n`,
  )
  // What `panda cssgen` runs
  const driver = await createNodeDriver({ cwd })
  return { config: driver.config, css: driver.cssgen().css }
}

const DIRECT_ALPHA = 'presets: [alpha]'
const DIRECT_BOTH = 'presets: [alpha, beta]'
const OWN_CSS = "staticCss: { css: [{ properties: { opacity: ['0.55'] } }] }"

describe('createCerberusConfig presets that Panda resolves', () => {
  test.each([
    ['a Promise', 'presets: [Promise.resolve(alpha)]', DIRECT_ALPHA],
    ['a name', "presets: ['./alpha-preset.ts']", DIRECT_ALPHA],
    ['nested in a Promise', 'presets: [Promise.resolve(nested)]', DIRECT_ALPHA],
    ['nested in a direct preset', 'presets: [nested]', DIRECT_ALPHA],
    [
      'a Promise before a direct preset',
      'presets: [Promise.resolve(alpha), beta]',
      DIRECT_BOTH,
    ],
    [
      'a Promise after a direct preset',
      'presets: [alpha, Promise.resolve(beta)]',
      DIRECT_BOTH,
    ],
    [
      'two Promises',
      'presets: [Promise.resolve(alpha), Promise.resolve(beta)]',
      DIRECT_BOTH,
    ],
    [
      'a Promise with css in the options',
      `presets: [Promise.resolve(alpha)], ${OWN_CSS}`,
      `${DIRECT_ALPHA}, ${OWN_CSS}`,
    ],
  ])('%s generates the CSS of a direct preset', async (_, options, direct) => {
    const [actual, expected] = [await generate(options), await generate(direct)]

    expect(expected.css).toContain('opacity: 0.37')
    expect(expected.css).toContain('[data-panda-theme=alpha]')
    expect(actual.css).toBe(expected.css)
  })

  test('a later Promise preset wins a theme from a direct one', async () => {
    const { config } = await generate(
      "presets: [preset('a', 'red', 'shared'), Promise.resolve(preset('b', 'blue', 'shared'))]",
    )

    expect(config.themes).toEqual({
      shared: { tokens: { colors: { mark: { value: 'blue' } } } },
    })
  })

  test('themes in the options win over a Promise preset', async () => {
    const { config } = await generate(
      "presets: [Promise.resolve(alpha)], themes: { alpha: { tokens: { colors: { mark: { value: 'green' } } } } }",
    )

    expect(config.themes).toEqual({
      alpha: { tokens: { colors: { mark: { value: 'green' } } } },
    })
  })

  test('registers each rule and theme once', async () => {
    const { config } = await generate(
      'presets: [alpha, Promise.resolve(alpha), Promise.resolve(nested)]',
    )

    expect(config.staticCss).toEqual({
      themes: ['alpha'],
      css: [{ properties: { opacity: ['0.37'] } }],
    })
  })
})

// A runtime `colorPalette` only has CSS because the design system's
// `staticCss.css` generates every palette.
describe('createCerberusConfig with a designSystem', () => {
  const DESIGN_SYSTEM = "designSystem: '@cerberus-design/react'"
  const PALETTES = ['action', 'secondaryAction', 'page', 'danger'].map(
    (palette) => `.cerberus-color-palette_${palette} {`,
  )

  test.each([
    ['nothing else', DESIGN_SYSTEM, []],
    ['css in the options', `${DESIGN_SYSTEM}, ${OWN_CSS}`, ['0.55']],
    [
      'css in extend',
      `${DESIGN_SYSTEM}, staticCss: { extend: { css: [{ properties: { opacity: ['0.66'] } }] } }`,
      ['0.66'],
    ],
    ['a direct preset', `${DESIGN_SYSTEM}, ${DIRECT_ALPHA}`, ['0.37']],
    [
      'a Promise preset and css in the options',
      `${DESIGN_SYSTEM}, presets: [Promise.resolve(alpha)], ${OWN_CSS}`,
      ['0.37', '0.55'],
    ],
  ])('keeps its palettes with %s', async (_, options, opacities) => {
    const { config, css } = await generate(options)

    for (const palette of PALETTES) expect(css).toContain(palette)
    for (const value of opacities) expect(css).toContain(`opacity: ${value};`)
    // The design system's rule, then one for each of the app's
    expect((config.staticCss as { css: unknown[] }).css).toHaveLength(
      1 + opacities.length,
    )
  })

  // Its own config is a createCerberusConfig too, between React's and the app's
  test('keeps the palettes of React through the Data Grid', async () => {
    const { css } = await generate("designSystem: '@cerberus-design/data-grid'")

    for (const palette of PALETTES) expect(css).toContain(palette)
  })

  // The snippet in docs/content/docs/styling/virtual-color.mdx
  test("generates an app's own palette when it is included", async () => {
    const { css } = await generate(`${DESIGN_SYSTEM}, theme: { extend: {
      colorPalette: { include: ['forest.*'] },
      semanticTokens: { colors: { forest: {
        bg: { initial: { value: '#14532d' } },
      } } },
    } }`)

    expect(css).toContain('.cerberus-color-palette_forest {')
    for (const palette of PALETTES) expect(css).toContain(palette)
  })
})

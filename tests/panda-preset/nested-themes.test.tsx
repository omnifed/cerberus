import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { createNodeDriver } from '@pandacss/dev/node'
import { Dialog, Portal, Theme, ThemeProvider } from '@cerberus-design/react'
import { act, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  createCascade,
  type Cascade,
  type ColorScheme,
} from '../test-utils/cascade'

// #2973: `<Theme mode="dark">` rendered light on a light page. Every selector it
// needed was in the CSS, but a later one won. So these generate Panda's real CSS,
// render real themes, and compare each section with a whole page in its theme
// and mode.

const THEMES = ['cerberus', 'acheron', 'elysium', 'oceanus'] as const
const MODES = ['light', 'dark', 'system'] as const
const SCHEMES: ColorScheme[] = ['light', 'dark']

type ThemeName = (typeof THEMES)[number]
type Mode = (typeof MODES)[number]
/** One level of the page, from `<html>` in. */
type Level = { theme?: ThemeName; mode?: Mode }

const ALL: Level[] = THEMES.flatMap((theme) =>
  MODES.map((mode) => ({ theme, mode })),
)
const LIGHT_AND_DARK = ALL.filter(({ mode }) => mode !== 'system')

const MODE_COLORS: Record<Mode, string> = {
  light: 'blue',
  dark: 'red',
  system: 'lime',
}
// The classes of `css({ _light: { outlineColor: 'blue' }, … })`
const MODE_STYLES = MODES.map(
  (mode) => `${mode}:cerberus-ring-c_${MODE_COLORS[mode]}`,
).join(' ')

const SETUPS = {
  'with the scoped Cerberus theme': "themes: ['cerberus'],",
  'without the scoped Cerberus theme': '',
}
type Setup = keyof typeof SETUPS
const setups = Object.keys(SETUPS) as Setup[]
const setupsAndSchemes = setups.flatMap((setup) =>
  SCHEMES.map((scheme): [Setup, ColorScheme] => [setup, scheme]),
)

// Inside `tests`, so the config file resolves the packages
const root = mkdtempSync(join(import.meta.dir, '.tmp-themes-'))
const sheets = {} as Record<Setup, string>

beforeAll(async () => {
  for (const [index, setup] of setups.entries()) {
    const cwd = join(root, String(index))
    await Bun.write(
      join(cwd, 'panda.config.ts'),
      `import { createCerberusConfig } from '@cerberus/panda-preset'
import { presetAcheronTheme } from '@cerberus/preset-acheron-theme'
import { presetElysiumTheme } from '@cerberus/preset-elysium-theme'
import { presetOceanusTheme } from '@cerberus/preset-oceanus-theme'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',
  presets: [presetAcheronTheme, presetElysiumTheme, presetOceanusTheme],
  include: [],
  staticCss: {
    ${SETUPS[setup]}
    css: [{
      properties: { outlineColor: ${JSON.stringify(Object.values(MODE_COLORS))} },
      conditions: ${JSON.stringify([...MODES, 'hover'])},
    }],
  },
})
`,
    )
    sheets[setup] = (await createNodeDriver({ cwd })).cssgen().css
  }
})
afterAll(() => rmSync(root, { recursive: true, force: true }))

const html = document.documentElement

function setPage({ theme, mode }: Level): void {
  html.classList.remove(...MODES)
  if (mode) html.classList.add(mode)
  if (theme) html.dataset.pandaTheme = theme
  else delete html.dataset.pandaTheme
}
afterEach(() => setPage({}))

/** A `<Theme>`, or the bare attribute or class when a level sets only one. */
function Section(props: Level & { children: ReactNode }) {
  const { theme, mode, children } = props
  if (theme && mode) {
    return (
      <Theme theme={theme} mode={mode} className={MODE_STYLES}>
        {children}
      </Theme>
    )
  }
  return (
    <div data-panda-theme={theme} className={mode}>
      {children}
    </div>
  )
}

const name = ({ theme, mode }: Level): string => `${theme ?? ''}.${mode ?? ''}`

// Primitives that only some of the themes define. No semantic token uses one
// from another theme, so it doesn't matter that they are inherited.
const NOT_IN_EVERY_THEME = /-(info-05|neutral-(0|15|95))$/

function colors(tokens: Cascade, element: Element): string {
  return [...tokens.variables(element)]
    .filter(([key]) => key.startsWith('--cerberus-colors-'))
    .filter(([key]) => !NOT_IN_EVERY_THEME.test(key))
    .map((entry) => entry.join(': '))
    .toSorted()
    .join('\n')
}

/** The colors of a whole page in each theme and mode. */
function pageColors(tokens: Cascade): Map<string, string> {
  return new Map(
    ALL.map((level) => {
      setPage(level)
      return [name(level), colors(tokens, html)]
    }),
  )
}

/** Renders each page, and lists what doesn't follow the nearest level. */
function findWrong(
  css: string,
  scheme: ColorScheme,
  pages: Level[][],
): string[] {
  const tokens = createCascade(css, 'tokens', scheme)
  const utilities = createCascade(css, 'utilities', scheme)
  const expected = pageColors(tokens)
  const wrong: string[] = []

  for (const [page, ...sections] of pages) {
    setPage(page)
    const { unmount } = render(
      sections.reduceRight<ReactNode>(
        (children, level) => <Section {...level}>{children}</Section>,
        <i data-testid="inside" className={MODE_STYLES} />,
      ),
    )
    const levels = [page, ...sections]
    const theme = levels.findLast((level) => level.theme)?.theme
    const mode = levels.findLast((level) => level.mode)?.mode as Mode
    const inside = screen.getByTestId('inside')
    const where = levels.map(name).join(' > ')

    if (colors(tokens, inside) !== expected.get(name({ theme, mode }))) {
      wrong.push(`${where}: tokens`)
    }
    if (utilities.declared(inside, 'outline-color') !== MODE_COLORS[mode]) {
      wrong.push(`${where}: _${mode} styles`)
    }
    unmount()
  }
  return wrong
}

describe.each(setupsAndSchemes)('nested themes %s, OS %s', (setup, scheme) => {
  test('each theme and mode has its own colors', () => {
    const pages = pageColors(createCascade(sheets[setup], 'tokens', scheme))
    const unique = new Set(
      LIGHT_AND_DARK.map((level) => pages.get(name(level))),
    )

    expect(unique.size).toBe(LIGHT_AND_DARK.length)
    for (const theme of THEMES) {
      expect(pages.get(`${theme}.system`)).toBe(pages.get(`${theme}.${scheme}`))
    }
  })

  test('a <Theme> wins over any page', () => {
    const pages = ALL.flatMap((page) => ALL.map((section) => [page, section]))

    expect(findWrong(sheets[setup], scheme, pages)).toEqual([])
  })

  test('the nearest of several <Theme>s wins', () => {
    const pages = THEMES.flatMap((theme, index) => {
      const other = THEMES[(index + 1) % THEMES.length]
      return MODES.flatMap((mode) =>
        MODES.flatMap((outer) =>
          MODES.flatMap((inner) => [
            [
              { theme, mode },
              { theme: other, mode: outer },
              { theme, mode: inner },
            ],
            [
              { theme, mode },
              { theme: other, mode: outer },
              { theme, mode },
              { theme: other, mode: inner },
            ],
          ]),
        ),
      )
    })

    expect(findWrong(sheets[setup], scheme, pages)).toEqual([])
  })

  test('a mode class or theme attribute alone keeps the other from around it', () => {
    const pages = LIGHT_AND_DARK.flatMap((page) => [
      [page, { mode: 'light' as const }],
      [page, { mode: 'dark' as const }],
      ...LIGHT_AND_DARK.filter(({ theme }) => theme !== page.theme).flatMap(
        (section) => [
          [page, section, { mode: 'light' as const }],
          [page, section, { mode: 'dark' as const }],
          // Cerberus needs its scoped theme for this
          [page, section, { theme: 'acheron' as const }],
        ],
      ),
    ])

    expect(findWrong(sheets[setup], scheme, pages)).toEqual([])
  })
})

describe.each(setups)('themes in React, %s', (setup) => {
  test('asChild on portalled content', () => {
    const tokens = createCascade(sheets[setup], 'tokens', 'light')
    const utilities = createCascade(sheets[setup], 'utilities', 'light')
    const expected = pageColors(tokens)
    setPage({ theme: 'acheron', mode: 'light' })

    render(
      <Dialog.Root open>
        <Portal>
          <Dialog.Positioner>
            <Theme theme="cerberus" mode="dark" asChild>
              <Dialog.Content data-testid="content" className={MODE_STYLES}>
                Content
              </Dialog.Content>
            </Theme>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>,
    )
    const content = screen.getByTestId('content')

    expect(colors(tokens, content)).toBe(
      expected.get('cerberus.dark') as string,
    )
    // Its own `_dark` styles apply, not only those of its children
    expect(utilities.declared(content, 'outline-color')).toBe(MODE_COLORS.dark)
  })

  test('a page that ThemeProvider sets', () => {
    const tokens = createCascade(sheets[setup], 'tokens', 'light')
    const expected = pageColors(tokens)

    act(() => {
      render(
        <ThemeProvider defaultTheme="oceanus" defaultColorMode="light">
          <i data-testid="page" />
          <Theme mode="dark">
            <i data-testid="section" />
          </Theme>
        </ThemeProvider>,
      )
    })

    expect(html.dataset.pandaTheme).toBe('oceanus')
    expect(colors(tokens, screen.getByTestId('page'))).toBe(
      expected.get('oceanus.light') as string,
    )
    expect(colors(tokens, screen.getByTestId('section'))).toBe(
      expected.get('cerberus.dark') as string,
    )
  })

  test('a mode style stays on its own element', () => {
    const utilities = createCascade(sheets[setup], 'utilities', 'light')
    setPage({ theme: 'cerberus', mode: 'light' })

    render(
      <div className={MODE_STYLES}>
        <div className="dark" data-testid="inner" />
      </div>,
    )

    expect(
      utilities.declared(screen.getByTestId('inner'), 'outline-color'),
    ).toBeUndefined()
  })
})

// A scoped rule wins a tie with an unscoped one, so with a more specific scope
// `_dark` would beat every state, on pages without a nested theme too
test.each(MODES)('_%s wins over a base style, but not over _hover', (mode) => {
  const css = sheets['without the scoped Cerberus theme']
  const utilities = createCascade(css, 'utilities', 'light')
  setPage({ theme: 'cerberus', mode })
  const base = 'cerberus-ring-c_red cerberus-ring-c_blue cerberus-ring-c_lime'

  render(
    <>
      <i data-testid="base" className={`${base} ${MODE_STYLES}`} />
      <i
        data-testid="hovered"
        data-hover=""
        className={`${MODE_STYLES} hover:cerberus-ring-c_${mode === 'light' ? 'red' : 'blue'}`}
      />
    </>,
  )

  const color = (id: string): string | undefined =>
    utilities.declared(screen.getByTestId(id), 'outline-color')
  expect(color('base')).toBe(MODE_COLORS[mode])
  expect(color('hovered')).toBe(mode === 'light' ? 'red' : 'blue')
})

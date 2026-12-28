import { defineConfig, type Config } from '@pandacss/dev'
import type { CssRule } from '@pandacss/types'
import {
  cerberusFactoryPlugin,
  resolveJsxModule,
} from './cerberus-factory-plugin'

/**
 * This module contains the Cerberus configuration options.
 * @module
 **/

const baseConfig: Config = defineConfig({
  preflight: true,
  prefix: 'cerberus',

  // Cerberus is the base theme, so its tokens are on the root. A `<Theme>` needs
  // them again to use Cerberus inside another theme. Without a mode class, the
  // section keeps the colors around it: these rules would follow the OS.
  cssVarRoot:
    ':where(:root, :host, [data-panda-theme=cerberus]:is(.light, .dark, .system))',

  jsxFramework: 'react',
  jsxFactory: 'styled',

  outdir: 'styled-system',
})

/**
 * ## createCerberusConfig
 * A function to define a PandaCSS configuration with built-in Cerberus settings.
 *
 * This helper will automatically merge themes from passed presets and register static
 * themes for CSS emission.
 *
 * ### Props
 *
 * | Prop | Type | Description |
 * | --- | --- | --- |
 * | options | Config  | A PandaCSS configuration object. |
 *
 * ### Returns
 * A PandaCSS configuration object with options provided merged with Cerberus settings.
 *
 * ### Example
 *
 * ```typescript
 * import { createCerberusConfig } from '@cerberus/panda-preset'
 *
 * export default createCerberusConfig({
 *   exclude: [],
 * })
 * ```
 */
export function createCerberusConfig(options?: Config): Config {
  const userPresets: Config['presets'] = options?.presets ?? []
  const userPlugins: Config['plugins'] = options?.plugins ?? []

  // Collect the `themes` and `staticCss` of every synchronous preset. String and
  // Promise presets can't be read yet; `keepPreset` adds them below.
  const mergedThemes: Record<string, any> = {}
  let presetThemes: string[] = []
  let presetCss: CssRule[] = []
  for (const preset of userPresets) {
    if (!preset || typeof preset === 'string' || preset instanceof Promise)
      continue

    presetThemes = union(presetThemes, preset.staticCss?.themes)
    presetCss = union(presetCss, preset.staticCss?.css)
    Object.assign(mergedThemes, preset.themes)
  }

  const themes = { ...mergedThemes, ...options?.themes }
  const staticThemes = union(presetThemes, options?.staticCss?.themes)
  const staticCss: NonNullable<Config['staticCss']> = {
    ...options?.staticCss,
    // Automatically register all detected theme names
    themes: staticThemes.length > 0 ? staticThemes : undefined,
    css: union(presetCss, options?.staticCss?.css),
  }

  // Where the css goes. A list here would replace the design system's, which
  // `keepPreset` never sees, so with one it goes in `extend`: Panda adds that.
  let cssOwner: { css?: CssRule[] } = staticCss
  if (options?.designSystem) {
    const { css, extend } = staticCss
    cssOwner = staticCss.extend = { ...extend, css: union(css, extend?.css) }
    delete staticCss.css
  }

  // Panda merges this config last, so its `staticCss` lists and `themes` replace
  // the ones from every preset. This updates them as Panda resolves each preset,
  // which is the first time a string, Promise or nested preset can be read.
  function keepPreset(preset: Config) {
    if (preset.staticCss?.themes?.length) {
      staticCss.themes = union(staticCss.themes, preset.staticCss.themes)
    }
    cssOwner.css = union(cssOwner.css, preset.staticCss?.css)

    // Drop our copy of its themes, so Panda's own merge applies them in order
    for (const name of Object.keys(preset.themes ?? {})) {
      if (!Object.hasOwn(options?.themes ?? {}, name)) delete themes[name]
    }
  }

  return defineConfig({
    ...baseConfig,
    ...options,

    plugins: [
      {
        name: 'clean-panda-colors',
        hooks: {
          'preset:resolved': ({ utils, preset, name }) => {
            keepPreset(preset)
            // Its css is in this config now. Left here, it would replace the
            // design system's.
            const kept = utils.omit(preset, ['staticCss.css'])
            if (name === '@pandacss/preset-panda') {
              return utils.omit(kept, ['theme.tokens.colors'])
            }
            return kept
          },
        },
      },
      // Extract style props passed to `cerberus.<el>` from @cerberus-design/react
      cerberusFactoryPlugin({
        jsxModule: resolveJsxModule({ ...baseConfig, ...options }),
      }),
      // Let the user override omiting panda colors if they want to keep them
      ...userPlugins,
    ],

    themes,
    staticCss,
  })
}

/** Joins two lists, leaving out values that are already in the first. */
function union<T>(list: readonly T[] = [], added: readonly T[] = []): T[] {
  const seen = new Set<string>()
  return [...list, ...added].filter((item) => {
    const key = JSON.stringify(item)
    return !seen.has(key) && seen.add(key)
  })
}

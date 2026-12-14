import type { Config, PandaPlugin } from '@pandacss/types'

/**
 * This module contains the Panda plugin that lets Panda extract styles from
 * the `cerberus` factory of `@cerberus-design/react`.
 * @module
 **/

/** Modules that export the `cerberus` factory to apps. */
export const CERBERUS_FACTORY_MODULES: (string | RegExp)[] = [
  '@cerberus-design/react',
  '@cerberus/react',
]

export interface CerberusFactoryPluginOptions {
  /**
   * Modules whose `cerberus` export is the factory. A string matches the
   * module exactly; a RegExp is tested against the import source.
   * @default CERBERUS_FACTORY_MODULES
   */
  modules?: (string | RegExp)[]
  /**
   * The module Panda reads as your JSX factory (`<outdir>/jsx`).
   * @default 'styled-system/jsx'
   */
  jsxModule?: string
}

// `import { a, b as c } from 'x'`. The braces bound the specifier list, so the
// match is linear. `import type { … }` never matches: types emit no styles.
const NAMED_IMPORT_RE = /import\s*\{([^{}]*)\}\s*from\s*(['"])([^'"\n]+)\2;?/g
const CERBERUS_SPECIFIER_RE = /^cerberus(?:\s+as\s+([A-Za-z_$][\w$]*))?$/

function matchesModule(source: string, modules: (string | RegExp)[]) {
  return modules.some((m) =>
    typeof m === 'string' ? m === source : m.test(source),
  )
}

/**
 * Rewrite each `cerberus` import from a factory module into
 * `import { styled as cerberus } from '<jsxModule>'`.
 *
 * Panda only extracts style props from the factory it generates (`styled`),
 * matched by its imported name. At runtime `cerberus.h2` is `styled.h2`
 * with Ark's `asChild`, so an alias gives Panda the same element and props.
 * The rewrite only feeds Panda's parser; it never reaches your bundle.
 */
export function rewriteCerberusFactoryImports(
  content: string,
  options: CerberusFactoryPluginOptions = {},
): string {
  const modules = options.modules ?? CERBERUS_FACTORY_MODULES
  const jsxModule = options.jsxModule ?? 'styled-system/jsx'
  if (!content.includes('cerberus')) return content

  return content.replace(
    NAMED_IMPORT_RE,
    (statement, specifiers: string, quote: string, source: string) => {
      if (!matchesModule(source, modules)) return statement

      const kept: string[] = []
      const locals: string[] = []
      for (const raw of specifiers.split(',')) {
        const specifier = raw.trim()
        if (!specifier) continue
        const factory = specifier.match(CERBERUS_SPECIFIER_RE)
        if (factory) locals.push(factory[1] ?? 'cerberus')
        else kept.push(specifier)
      }
      if (locals.length === 0) return statement

      const rest = kept.length
        ? `import { ${kept.join(', ')} } from ${quote}${source}${quote};`
        : ''
      const aliases = locals
        .map((local) => `import { styled as ${local} } from '${jsxModule}';`)
        .join(' ')
      return [rest, aliases].filter(Boolean).join(' ')
    },
  )
}

/**
 * The JSX module Panda reads for a config: the first `importMap.jsx` entry,
 * or `<outdir name>/jsx`. Mirrors Panda's own import map defaults.
 */
export function resolveJsxModule(config?: Config): string {
  const outdir = (config?.outdir ?? 'styled-system').split('/').filter(Boolean)
  const outdirName = outdir.at(-1) ?? 'styled-system'
  const first = Array.isArray(config?.importMap)
    ? config.importMap[0]
    : config?.importMap
  if (typeof first === 'string') return `${first}/jsx`
  const jsx = first?.jsx
  if (Array.isArray(jsx) && jsx.length) return jsx[0]
  if (typeof jsx === 'string') return jsx
  return `${outdirName}/jsx`
}

/**
 * ## cerberusFactoryPlugin
 * A Panda plugin that extracts the style props and `css` you pass to
 * `cerberus.<element>` and `cerberus(component)` from
 * `@cerberus-design/react`. Without it, Panda generates no CSS for them.
 *
 * `createCerberusConfig` adds it for you. Add it yourself only when you
 * build your config with Panda's `defineConfig`.
 *
 * ### Example
 *
 * ```typescript
 * import { defineConfig } from '@pandacss/dev'
 * import { cerberusFactoryPlugin } from '@cerberus/panda-preset'
 *
 * export default defineConfig({
 *   designSystem: '@cerberus-design/react',
 *   plugins: [cerberusFactoryPlugin()],
 * })
 * ```
 */
export function cerberusFactoryPlugin(
  options: CerberusFactoryPluginOptions = {},
): PandaPlugin {
  return {
    name: 'cerberus-factory',
    hooks: {
      'parser:before': ({ content }) => {
        const next = rewriteCerberusFactoryImports(content, options)
        return next === content ? undefined : next
      },
    },
  }
}

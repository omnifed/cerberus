/**
 * What a project's Panda config sets that decides whether a styling rewrite is
 * safe: the JSX factory `styled-system/jsx` exports, the extension Panda
 * writes its files with, and the folder it writes them to.
 *
 * The config is read statically. A value the code can't pin down (a spread
 * after it, a variable, a config built by a function of the app's own) is
 * `null`, and the transforms flag what depends on it instead of rewriting.
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import jscodeshift, { type ASTPath } from 'jscodeshift'
import { parserFor } from './transforms/js'

/** The settings of one Panda config, after this run. */
export interface PandaConfig {
  /** The config file, relative to the working directory, `/` separators. */
  file: string
  /**
   * The factory `styled-system/jsx` exports (`styled`), or `null` when the
   * config doesn't set it in a way the codemod can read.
   */
  jsxFactory: string | null
  /** `js`, `mjs` or `ts` (Panda v2 writes `.js` by default), or `null`. */
  outExtension: string | null
  /** The output folder as written (`styled-system` by default), or `null`. */
  outdir: string | null
}

export type PandaSettings = Omit<PandaConfig, 'file'>

/** Config file names Panda loads, in its own order. */
export const PANDA_CONFIG_FILES = [
  'panda.config.ts',
  'panda.config.mts',
  'panda.config.cts',
  'panda.config.js',
  'panda.config.mjs',
  'panda.config.cjs',
]

/** Where the config helpers come from: Cerberus v1, v2 and Panda. */
const HELPER_SOURCES = new Set([
  '@cerberus/panda-preset',
  '@jsr/cerberus__panda-preset',
  '@pandacss/dev',
])
/** Helpers that return their argument with Panda's defaults for these keys. */
const HELPERS = new Set(['createCerberusConfig', 'defineConfig'])

/** What Panda v2 and v2 `createCerberusConfig` use when a key isn't set. */
const DEFAULTS: PandaSettings = {
  jsxFactory: 'styled',
  outExtension: 'js',
  outdir: 'styled-system',
}

const UNKNOWN: PandaSettings = {
  jsxFactory: null,
  outExtension: null,
  outdir: null,
}

const unwrap = (node: any): any =>
  node &&
  (node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'ParenthesizedExpression')
    ? unwrap(node.expression)
    : node

const keyName = (property: any): string | undefined =>
  property.computed ? undefined : (property.key?.name ?? property.key?.value)

/**
 * The value an object literal gives `key`: a string, `null` when it can't be
 * read (not a string literal, or a spread or computed key may set it), or
 * `undefined` when nothing sets it.
 */
function valueOf(object: any, key: string): string | null | undefined {
  let value: string | null | undefined
  for (const property of object.properties) {
    if (
      property.type === 'SpreadElement' ||
      property.type === 'SpreadProperty'
    ) {
      value = null
    } else if (property.computed) {
      value = null
    } else if (keyName(property) === key) {
      const node = unwrap(property.value)
      value =
        (node?.type === 'StringLiteral' || node?.type === 'Literal') &&
        typeof node.value === 'string'
          ? node.value
          : node?.type === 'TemplateLiteral' && node.expressions.length === 0
            ? node.quasis[0].value.cooked
            : null
    }
  }
  return value
}

/** Read the settings from a config's source. */
export function readPandaSettings(source: string, file: string): PandaSettings {
  let root
  try {
    root = jscodeshift.withParser(parserFor(file))(source)
  } catch {
    return UNKNOWN
  }
  const j = jscodeshift

  // Local names of the helpers: `import { defineConfig as d } from …`
  const helpers = new Map<string, string>()
  root.find(j.ImportDeclaration).forEach((p: ASTPath<any>) => {
    if (!HELPER_SOURCES.has(p.node.source.value)) return
    for (const s of p.node.specifiers ?? []) {
      if (s.type === 'ImportSpecifier')
        helpers.set(s.local.name, s.imported.name)
    }
  })
  // `const { defineConfig } = require('@pandacss/dev')`
  root.find(j.VariableDeclarator).forEach((p: ASTPath<any>) => {
    const init = p.node.init
    if (
      p.node.id.type !== 'ObjectPattern' ||
      init?.type !== 'CallExpression' ||
      init.callee.name !== 'require' ||
      !HELPER_SOURCES.has(init.arguments[0]?.value)
    ) {
      return
    }
    for (const property of p.node.id.properties) {
      const name = keyName(property)
      if (name && property.value?.type === 'Identifier') {
        helpers.set(property.value.name, name)
      }
    }
  })

  // The exported config: `export default …` or `module.exports = …`
  let exported: any
  root.find(j.ExportDefaultDeclaration).forEach((p: ASTPath<any>) => {
    exported = p.node.declaration
  })
  root.find(j.AssignmentExpression).forEach((p: ASTPath<any>) => {
    const left = p.node.left
    if (
      left.type === 'MemberExpression' &&
      left.object.name === 'module' &&
      (left.property.name ?? left.property.value) === 'exports'
    ) {
      exported = p.node.right
    }
  })

  /** The config object an expression evaluates to, followed through names. */
  const configObject = (node: any, seen = new Set<string>()): any => {
    node = unwrap(node)
    if (node?.type === 'ObjectExpression') return node
    if (node?.type === 'CallExpression' && node.callee.type === 'Identifier') {
      const helper = helpers.get(node.callee.name)
      if (!helper || !HELPERS.has(helper)) return undefined
      const [argument] = node.arguments
      return argument ? configObject(argument, seen) : { properties: [] }
    }
    if (node?.type === 'Identifier' && !seen.has(node.name)) {
      seen.add(node.name)
      const declarator = root
        .find(j.VariableDeclarator, { id: { name: node.name } })
        .filter((p: ASTPath<any>) => p.scope?.isGlobal)
      return declarator.length === 1
        ? configObject(declarator.get().node.init, seen)
        : undefined
    }
    return undefined
  }

  const object = configObject(exported)
  if (!object) return UNKNOWN
  const settings = { ...UNKNOWN }
  for (const key of Object.keys(DEFAULTS) as Array<keyof PandaSettings>) {
    const value = valueOf(object, key)
    settings[key] = value === undefined ? DEFAULTS[key] : value
  }
  return settings
}

/** The first Panda config file in `dir`, if any. */
export function configIn(dir: string): string | undefined {
  return PANDA_CONFIG_FILES.map((name) => path.join(dir, name)).find((file) =>
    existsSync(file),
  )
}

/**
 * Where to look for the config that generates the `styled-system` a
 * specifier points at, or `null` when it's a package (`@acme/ui/styled-system`),
 * whose config isn't the app's.
 */
export function searchStart(
  absoluteFile: string,
  specifier?: string,
): string | null {
  const dir = path.dirname(absoluteFile)
  if (!specifier) return dir
  const at = specifier.search(/(?:^|\/)styled-system(?:\/|$)/)
  if (at === -1) return dir
  const prefix = specifier.slice(0, at)
  if (/^\.\.?(?:\/|$)/.test(specifier) || path.isAbsolute(specifier)) {
    // The folder that holds `styled-system`
    return path.resolve(dir, prefix || '.')
  }
  if (/^@[\w.-]+\//.test(prefix)) return null
  return dir
}

export interface PandaReaderOptions {
  cwd: string
  /**
   * The source a config will have after this run, when the run changes it.
   * Returns `undefined` for a config the run doesn't change.
   */
  transformed?: (absolute: string, source: string) => string | undefined
}

/**
 * Finds and reads the Panda config for a file, once per config. The search
 * walks up from the file's folder, or from the folder that holds the
 * `styled-system` of a relative specifier.
 */
export function pandaConfigReader(options: PandaReaderOptions) {
  const byDir = new Map<string, string | null>()
  const byFile = new Map<string, PandaConfig>()
  const reading = new Set<string>()

  const find = (start: string): string | null => {
    const cached = byDir.get(start)
    if (cached !== undefined) return cached
    const parent = path.dirname(start)
    const found = configIn(start) ?? (parent === start ? null : find(parent))
    byDir.set(start, found)
    return found
  }

  const read = (absolute: string): PandaConfig => {
    const cached = byFile.get(absolute)
    if (cached) return cached
    const file = path.relative(options.cwd, absolute).split(path.sep).join('/')
    let source: string
    try {
      source = readFileSync(absolute, 'utf8')
    } catch {
      const unknown = { file, ...UNKNOWN }
      byFile.set(absolute, unknown)
      return unknown
    }
    // A config that the run itself reads (styling a path in the config) sees
    // its source as it is
    if (!reading.has(absolute)) {
      reading.add(absolute)
      source = options.transformed?.(absolute, source) ?? source
      reading.delete(absolute)
    }
    const config = { file, ...readPandaSettings(source, absolute) }
    byFile.set(absolute, config)
    return config
  }

  return (absoluteFile: string, specifier?: string): PandaConfig | null => {
    const start = searchStart(absoluteFile, specifier)
    const found = start === null ? null : find(start)
    return found ? read(found) : null
  }
}

/**
 * v1 apps aliased single `styled-system` folders for their bundler. Cerberus
 * v2 files import the ones in `STYLED_SYSTEM_FOLDERS`, so a set that lacks one
 * doesn't build. A complete set does, and stays.
 *
 * In Turbopack's `resolveAlias`, an incomplete set becomes one
 * `styled-system/*` alias. That one finds `index.js` but not `index.mjs`, so
 * with `outExtension: 'mjs'` it's flagged. So is a webpack or Vite `alias`,
 * where the right form depends on how the app writes absolute paths.
 */
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import {
  isString,
  lineOf,
  propertyKey,
  quotedString,
  staticText,
  type JsTransformApi,
} from '../js'

/** What the Cerberus v2 packages import from `styled-system` (a test checks it). */
export const STYLED_SYSTEM_FOLDERS = [
  'css',
  'jsx',
  'jsx/factory',
  'patterns',
  'recipes',
]

/** The folders that a list of alias keys (`styled-system/css`) leaves out. */
export function uncoveredFolders(keys: readonly string[]): string[] {
  const covered = new Set(keys.map((key) => key.replace(/\$$/, '')))
  return STYLED_SYSTEM_FOLDERS.filter((f) => !covered.has(`styled-system/${f}`))
}

/** `styled-system`, or a folder or file in it, as an alias key. */
const ALIAS_KEY = /^styled-system(?:\/([^*$]+))?\$?$/
/** The path it points at: the folder's prefix, then what's inside. */
const ALIAS_PATH =
  /^((?:.*\/)?styled-system)(?:\/(.+?))??(?:\/index)?(?:\.m?js)?\/?$/

const isProperty = (node: any) =>
  node.type === 'ObjectProperty' || node.type === 'Property'

/** The `styled-system` folder an alias points at, when it's the same path in it. */
function aliasFolder(property: any): string | undefined {
  const key = ALIAS_KEY.exec(propertyKey(property) ?? '')
  const target = ALIAS_PATH.exec(staticText(property.value) ?? '')
  return key && target && key[1] === target[2] ? target[1] : undefined
}

export function bundlerAliases({ j, root, context }: JsTransformApi) {
  let changed = false
  root.find(j.ObjectExpression).forEach((path: ASTPath<any>) => {
    const parent = path.parent?.node
    if (!parent || !isProperty(parent) || path.name !== 'value') return
    const kind = propertyKey(parent)
    if (kind !== 'resolveAlias' && kind !== 'alias') return
    const properties: any[] = path.node.properties
    const aliases = properties.filter(
      (p) => isProperty(p) && ALIAS_KEY.test(propertyKey(p) ?? ''),
    )
    const keys = aliases.map((p) => propertyKey(p) as string)
    const missing = uncoveredFolders(keys)
    if (!aliases.length || !missing.length) return
    // The whole folder: right for webpack and Vite, but not for Turbopack
    if (kind === 'alias' && keys.some((key) => /^styled-system\$?$/.test(key)))
      return
    if (properties.some((p) => propertyKey(p) === 'styled-system/*')) return

    const folders = new Set(aliases.map(aliasFolder))
    const [folder] = folders
    const extension = context.panda(`${folder}/css/index.mjs`)?.outExtension
    if (kind === 'resolveAlias' && folders.size === 1 && folder) {
      if (extension === 'js') {
        const [first, ...rest] = aliases
        for (const alias of aliases) {
          context.edit(
            lineOf(alias),
            staticText(alias.value) as string,
            `${folder}/*`,
          )
        }
        const quote =
          (isString(first.value) && first.value.extra?.raw[0]) || "'"
        first.key = quotedString(j, 'styled-system/*', quote)
        first.value = quotedString(j, `${folder}/*`, quote)
        first.computed = false
        path.node.properties = properties.filter((p) => !rest.includes(p))
        changed = true
        return
      }
    }
    const names = missing.map((f) => `styled-system/${f}`).join(', ')
    context.flag(
      lineOf(aliases[0]),
      'styled-system-alias',
      `Cerberus v2 files also import ${names}, which these aliases don't cover. ${
        kind === 'alias'
          ? "Use one alias for the whole folder: 'styled-system' and its absolute path."
          : extension === 'mjs'
            ? 'Add one for each, as for the others: Turbopack finds no index.mjs through a styled-system/* alias.'
            : "Use one alias for the whole folder: 'styled-system/*': './styled-system/*', with the path of your folder."
      }`,
      guide('3-update-path-aliases'),
    )
  })
  return changed
}

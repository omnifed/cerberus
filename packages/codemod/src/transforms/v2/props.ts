/**
 * `v2/props`: component props and parts that changed (guide §4, §6, §7).
 *
 * Rewrites:
 * - `shape="default"` → `shape="squared"` on `Button` and `SplitButton`
 * - `Tabs.Tab`/`Tabs.Panel` → `Tabs.Trigger`/`Tabs.Content`
 * - `DialogProvider` → `Dialog.Root`
 * - `<Text as="h1">` → `<cerberus.h1>` when `as` is a string literal
 *
 * Flags: `<Text as>` with any other value, `<Table.Root caption>`,
 * `CircularProgress` `bgStyle`, `Accordion.ItemGroup` without `value`, and
 * Tag palette, shape and usage combinations v2 doesn't have.
 */
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import {
  CERBERUS_SOURCE,
  isCerberusSource,
  rewriteCerberusImports,
} from '../cerberus-imports'
import {
  dotted,
  findReferences,
  jsTransform,
  lineOf,
  moduleBindings,
  quotedString,
  removeStatement,
} from '../js'
import { PROP_MEMBER_RENAMES, RENAME_TABLE, type Target } from './rename-table'

const PROPS_TABLE: ReadonlyMap<string, Target> = new Map([
  ['DialogProvider', RENAME_TABLE.get('DialogProvider') as Target],
])

const PROPS_URL = guide('7-prop-and-variant-changes')
const TEXT_URL = guide('text-is-deprecated')
const CLOSABLE_PALETTES = new Set(['action', 'secondaryAction', 'danger'])
const HTML_ELEMENT = /^[a-z][a-z0-9]*$/

/** A JSX attribute's static string value, `null` if it has no value, or `undefined` if it isn't static. */
function staticValue(attribute: any): string | null | undefined {
  const value = attribute.value
  if (value === null) return null
  const node =
    value.type === 'JSXExpressionContainer' ? value.expression : value
  if (node.type === 'StringLiteral' || node.type === 'Literal') {
    return typeof node.value === 'string' ? node.value : undefined
  }
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked
  }
  return undefined
}

/** `Table.Root` → `['Table', 'Root']`; `null` for namespaced names (`svg:g`). */
function jsxName(name: any): string[] | null {
  if (name.type === 'JSXIdentifier') return [name.name]
  if (name.type !== 'JSXMemberExpression') return null
  const object = jsxName(name.object)
  return object && [...object, name.property.name]
}

export const props = jsTransform(
  {
    name: 'v2/props',
    title: 'Props',
    summary: 'Button shape, Tabs, DialogProvider, Text as → cerberus.*',
    sections: ['7-prop-and-variant-changes', 'text-is-deprecated', 'table'],
    description:
      'shape="default" → "squared", Tabs.Tab/Panel → Trigger/Content, DialogProvider → Dialog.Root, <Text as> → cerberus.<el>, flags changed props',
  },
  ({ j, root, context }) => {
    let changed = rewriteCerberusImports(j, root, context, {
      table: PROPS_TABLE,
      members: PROP_MEMBER_RENAMES,
    })

    // What the file imports from Cerberus: local name → imported name
    const named = new Map<
      string,
      { imported: string; declaration: ASTPath<any> }
    >()
    const namespaces = new Set<string>()
    root
      .find(j.ImportDeclaration)
      .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))
      .forEach((p: ASTPath<any>) => {
        for (const s of p.node.specifiers ?? []) {
          if (s.type === 'ImportSpecifier') {
            named.set(s.local.name, {
              imported: s.imported.name,
              declaration: p,
            })
          } else if (s.type === 'ImportNamespaceSpecifier') {
            namespaces.add(s.local.name)
          }
        }
      })
    if (named.size === 0 && namespaces.size === 0) return changed

    /**
     * The v2 name of a JSX element (`Table.Root`, `Button`), whatever it's
     * imported as, or `null` when it isn't Cerberus.
     */
    const resolve = (parts: string[]): string | null => {
      let [first, ...rest] = parts
      if (namespaces.has(first) && rest.length) {
        ;[first, ...rest] = rest
      } else {
        const binding = named.get(first)
        if (!binding) return null
        first = binding.imported
      }
      const target = RENAME_TABLE.get(first)
      if (target?.kind === 'member') {
        return [target.namespace, target.member, ...rest].join('.')
      }
      if (target?.kind === 'parts') first = target.namespace
      return [first, ...rest].join('.')
    }

    // `cerberus` from Cerberus React, added the first time <Text as> needs it
    let cerberusLocal: string | null | undefined
    const useCerberus = (textLocal: string): string | null => {
      if (cerberusLocal !== undefined) return cerberusLocal
      const existing = [...named].find(([, b]) => b.imported === 'cerberus')
      if (existing) return (cerberusLocal = existing[0])
      if (moduleBindings(j, root).has('cerberus')) return (cerberusLocal = null)
      const { declaration } = named.get(textLocal) as {
        declaration: ASTPath<any>
      }
      const specifier = j.importSpecifier(
        j.identifier('cerberus'),
        j.identifier('cerberus'),
      )
      // Deep paths (`/text`) don't export the factory: import it from the root
      const [, pkg, deep] = CERBERUS_SOURCE.exec(
        declaration.node.source.value,
      ) as RegExpExecArray
      if (deep) {
        declaration.insertAfter(
          j.importDeclaration([specifier], j.stringLiteral(pkg)),
        )
      } else {
        declaration.node.specifiers.push(specifier)
      }
      return (cerberusLocal = 'cerberus')
    }

    root.find(j.JSXElement).forEach((path: ASTPath<any>) => {
      const opening = path.node.openingElement
      const parts = jsxName(opening.name)
      const name = parts && resolve(parts)
      if (!name) return
      const attributes: any[] = opening.attributes
      const attribute = (key: string) =>
        attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === key)
      const hasSpread = attributes.some((a) => a.type === 'JSXSpreadAttribute')
      const line = lineOf(opening)

      if (
        name === 'Button' ||
        name === 'SplitButton' ||
        name === 'Button.SplitButton'
      ) {
        const shape = attribute('shape')
        if (shape && staticValue(shape) === 'default') {
          const raw: string = shape.value.extra?.raw ?? '"'
          shape.value = quotedString(j, 'squared', raw[0] === "'" ? "'" : '"')
          context.edit(line, 'shape="default"', 'shape="squared"')
          changed = true
        }
      }

      if (name === 'Text') {
        const as = attribute('as')
        if (!as) return
        const element = staticValue(as)
        if (!element || !HTML_ELEMENT.test(element)) {
          context.flag(
            line,
            "Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…).",
            TEXT_URL,
          )
          return
        }
        // Through a namespace import: C.Text → C.cerberus.h1
        const factory = namespaces.has(parts[0])
          ? [parts[0], 'cerberus']
          : [useCerberus(parts[0])]
        if (factory[factory.length - 1] === null) {
          context.flag(
            line,
            'Text is deprecated: use cerberus.<element>, but cerberus is already a name in this file. Rename one and import cerberus from @cerberus-design/react.',
            TEXT_URL,
          )
          return
        }
        const elementName = dotted(
          j,
          [...(factory as string[]), element],
          'jsx',
        )
        opening.name = elementName
        if (path.node.closingElement) {
          path.node.closingElement.name = dotted(
            j,
            [...(factory as string[]), element],
            'jsx',
          )
        }
        attributes.splice(attributes.indexOf(as), 1)
        context.edit(line, `<Text as="${element}">`, `<cerberus.${element}>`)
        changed = true
      }

      if (name === 'Table.Root' && attribute('caption')) {
        context.flag(
          line,
          'Table.Root is only the wrapping div in v2: move caption and the table to <Table caption>.',
          guide('table'),
        )
      }

      if (name === 'CircularProgress' && attribute('bgStyle')) {
        context.flag(
          line,
          'bgStyle was removed from CircularProgress: use usage="filled" or usage="transparent".',
          PROPS_URL,
        )
      }

      if (name === 'Accordion.ItemGroup' && !attribute('value') && !hasSpread) {
        context.flag(
          line,
          'Accordion.ItemGroup requires a value in v2.',
          PROPS_URL,
        )
      }

      if (name === 'Tag') {
        const value = (key: string, fallback?: string) => {
          const found = attribute(key)
          return found ? staticValue(found) : hasSpread ? undefined : fallback
        }
        const closable = Boolean(attribute('onClick'))
        const palette = value('palette')
        const usage = value('usage', 'filled')
        if (closable && attribute('shape')) {
          context.flag(
            line,
            'Closable tags (with onClick) have no shape in v2.',
            PROPS_URL,
          )
        }
        if (
          closable &&
          typeof palette === 'string' &&
          !CLOSABLE_PALETTES.has(palette)
        ) {
          context.flag(
            line,
            `Closable tags take palette action, secondaryAction or danger in v2, not ${palette}.`,
            PROPS_URL,
          )
        }
        if (!closable && palette === 'secondaryAction' && usage === 'filled') {
          context.flag(
            line,
            'Filled tags have no secondaryAction palette in v2: use another palette or usage="outlined".',
            PROPS_URL,
          )
        }
        if (
          attribute('gradient') &&
          typeof usage === 'string' &&
          usage !== 'outlined'
        ) {
          context.flag(
            line,
            'Gradient tags take only usage="outlined" in v2.',
            PROPS_URL,
          )
        }
      }
    })

    // Drop Text imports that <cerberus.x> replaced
    if (cerberusLocal) {
      for (const [local, binding] of named) {
        if (binding.imported !== 'Text') continue
        if (findReferences(j, root, local).length) continue
        const declaration = binding.declaration
        declaration.node.specifiers = declaration.node.specifiers.filter(
          (s: any) => s.local.name !== local,
        )
        if (declaration.node.specifiers.length === 0)
          removeStatement(declaration)
      }
    }

    return changed
  },
)

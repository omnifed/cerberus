/**
 * `d` is the SVG path property in Panda, not short for `display`. In v1,
 * `d="flex"` got the class `d_flex`, which was also the class of
 * `display: flex`, so it worked wherever another file wrote that one. v2's
 * class names don't collide, and `d` does nothing.
 *
 * `d` becomes `display` on Panda's elements, Cerberus components and in Panda's
 * style functions, when its value can only be a display. It's never touched on a `path`, and
 * flagged where the codemod can't tell.
 */
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import { isCerberusSource } from '../cerberus-imports'
import {
  isString,
  lineOf,
  propertyKey,
  resolvesToModule,
  staticText,
  unwrap,
  type JsTransformApi,
} from '../js'

export const D_PROP_SECTION = 'the-d-style-prop'

/** The values of `display`. `inherit` and the like are left out: any property takes them. */
const DISPLAYS = new Set([
  'block',
  'contents',
  'flex',
  'flow-root',
  'grid',
  'inline',
  'inline-block',
  'inline-flex',
  'inline-grid',
  'inline-table',
  'list-item',
  'none',
  'table',
  'table-caption',
  'table-cell',
  'table-column',
  'table-column-group',
  'table-footer-group',
  'table-header-group',
  'table-row',
  'table-row-group',
])
const PANDA_SOURCE =
  /(?:^|\/)styled-system\/(?:css|jsx|patterns)(?:\/[\w.-]+)?$|^@pandacss\/dev$/
const VARIANTS = new Set(['variants', 'defaultVariants', 'compoundVariants'])

const isProperty = (node: any) =>
  node?.type === 'ObjectProperty' || node?.type === 'Property'

interface Leaves {
  display: number
  other: number
  unknown: number
}

/** Count what a value can be, through conditions, arrays and responsive objects. */
function leavesOf(
  node: any,
  found: Leaves = { display: 0, other: 0, unknown: 0 },
): Leaves {
  const value = unwrap(node)
  const text = staticText(value)
  if (text !== undefined) {
    const keyword = text.replace(/\s*!(?:important)?$/, '')
    found[DISPLAYS.has(keyword) ? 'display' : 'other']++
    return found
  }
  switch (value?.type) {
    case 'JSXExpressionContainer':
      return leavesOf(value.expression, found)
    case 'ConditionalExpression':
      leavesOf(value.consequent, found)
      return leavesOf(value.alternate, found)
    case 'LogicalExpression':
      if (value.operator !== '&&') leavesOf(value.left, found)
      return leavesOf(value.right, found)
    case 'ArrayExpression':
      for (const element of value.elements) {
        if (element) leavesOf(element, found)
      }
      return found
    case 'ObjectExpression':
      for (const property of value.properties) {
        if (isProperty(property)) leavesOf(property.value, found)
        else found.unknown++
      }
      return found
    case 'NullLiteral':
    case 'BooleanLiteral':
      return found
    default:
      if (value?.type !== 'Identifier' || value.name !== 'undefined')
        found.unknown++
      return found
  }
}

export function displayShorthand({ j, root, context }: JsTransformApi) {
  let changed = false
  /** Names from Panda: `css`, `Box`, `styled`, `defineRecipe`… */
  const panda = new Set<string>()
  /** Names from Cerberus, whose components take the same style props. */
  const cerberus = new Set<string>()
  root.find(j.ImportDeclaration).forEach((p: ASTPath<any>) => {
    const source: string = p.node.source.value
    const names = PANDA_SOURCE.test(source)
      ? panda
      : isCerberusSource(source)
        ? cerberus
        : null
    for (const s of p.node.specifiers ?? []) names?.add(s.local.name)
  })
  /** Whether `a` in `a`, `a.b` and `a.b.c` is one of these imports. */
  const isFrom = (names: Set<string>, path: ASTPath<any>, node: any) => {
    while (node.object) node = node.object
    return names.has(node.name) && resolvesToModule(path, node.name, false)
  }

  /** What an opening element is, for `d`. */
  const elementKind = (path: ASTPath<any>, element: any) => {
    const { name } = element
    const last = name.type === 'JSXMemberExpression' ? name.property : name
    const as = element.attributes.find(
      (a: any) => a.type === 'JSXAttribute' && a.name.name === 'as',
    )
    if (last.name === 'path' || leafText(as?.value) === 'path') return 'path'
    if (name.type === 'JSXIdentifier' && /^[a-z]/.test(name.name)) return 'host'
    return isFrom(panda, path, name) || isFrom(cerberus, path, name)
      ? 'known'
      : 'unknown'
  }

  const flag = (node: any, message: string) =>
    context.flag(
      lineOf(node),
      'd-style-prop',
      `d is the SVG path property in Panda, not display, so v2 applies no display here. ${message}`,
      guide(D_PROP_SECTION),
    )

  /** Rename, flag or leave one `d`. `known`: Panda reads it. */
  const settle = (
    node: any,
    known: boolean,
    taken: boolean,
    rename: () => void,
  ) => {
    const { display, other, unknown } = leavesOf(node.value)
    if (other || !(display || (known && unknown))) return
    if (unknown) {
      flag(node, 'If this value is a display, rename d to display.')
    } else if (!known) {
      flag(
        node,
        'If this ends up as a style prop or in css(), rename d to display.',
      )
    } else if (taken) {
      flag(
        node,
        'This already sets display too: remove d, or keep the value you want.',
      )
    } else {
      rename()
      context.edit(lineOf(node), 'd', 'display')
      changed = true
    }
  }

  // <Box d="flex" />
  root.find(j.JSXAttribute).forEach((path: ASTPath<any>) => {
    const node = path.node
    if (node.name.name !== 'd' || !node.value) return
    const element = path.parent.node
    const kind = elementKind(path, element)
    if (kind === 'path' || kind === 'host') return
    settle(
      node,
      kind === 'known',
      element.attributes.some((a: any) => a.name?.name === 'display'),
      () => {
        node.name = j.jsxIdentifier('display')
      },
    )
  })

  // css({ d: 'flex' }), cva({ base: { d: 'flex' } }), css={{ d: 'flex' }}
  root.find(j.Node).forEach((path: ASTPath<any>) => {
    const node = path.node
    if (!isProperty(node) || node.computed || propertyKey(node) !== 'd') return
    const object = path.parent.node
    if (object.type !== 'ObjectExpression') return
    const known = styleObject(path)
    if (known === null) return
    settle(
      node,
      known,
      object.properties.some(
        (p: any) => isProperty(p) && propertyKey(p) === 'display',
      ),
      () => {
        node.shorthand = false
        node.key = isString(node.key)
          ? j.stringLiteral('display')
          : j.identifier('display')
      },
    )
  })

  /**
   * Whether an object property is in a style object: `true` when Panda reads
   * it, `false` for an object that may end up in one, `null` when it isn't
   * one or styles a `path`.
   */
  function styleObject(property: ASTPath<any>): boolean | null {
    const object = property.parent.node
    let path: ASTPath<any> = property.parent
    for (; path.parent; path = path.parent) {
      const parent = path.parent.node
      if (isProperty(parent)) {
        const key = propertyKey(parent) ?? ''
        // { '& path': { d: 'none' } }
        if (/(?:^|[^\w-])path(?![\w-])/.test(key)) return null
        // { variants: { d: … } } and { compoundVariants: [{ d: … }] } name a variant
        if (
          VARIANTS.has(key) &&
          (path.node === object || path.node.elements?.includes(object))
        )
          return null
      } else if (parent.type === 'JSXAttribute') {
        const name = String(parent.name.name)
        if (name !== 'css' && !name.startsWith('_')) return null
        const kind = elementKind(path.parent, path.parent.parent.node)
        return kind === 'path' || kind === 'host' ? null : true
      } else if (
        parent.type === 'CallExpression' ||
        parent.type === 'OptionalCallExpression'
      ) {
        if (!isFrom(panda, path, parent.callee)) return null
        return onPath(path.parent) ? null : true
      } else if (!PASSES_THROUGH.has(parent.type)) {
        break
      }
    }
    return panda.size > 0 ? false : null
  }

  /** `<path className={css(…)} />` */
  function onPath(call: ASTPath<any>): boolean {
    for (let up = call.parent; up; up = up.parent) {
      if (up.node.type === 'JSXAttribute') {
        return elementKind(up, up.parent.node) === 'path'
      }
    }
    return false
  }

  return changed
}

/** What can sit between a style object and what reads it. */
const PASSES_THROUGH = new Set([
  'ObjectExpression',
  'ArrayExpression',
  'ConditionalExpression',
  'LogicalExpression',
  'SpreadElement',
  'SpreadProperty',
  'JSXExpressionContainer',
  'ParenthesizedExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
])

/** The text of an attribute value: `"path"`, `{'path'}`. */
const leafText = (value: any): string | undefined =>
  staticText(
    value?.type === 'JSXExpressionContainer' ? value.expression : value,
  )

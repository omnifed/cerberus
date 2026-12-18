/**
 * v1 object exports whose members don't mean what the v2 member of the same
 * name means: v1 `Tabs.List` rendered the active indicator, v2 `Tabs.List`
 * is the bare list. v2/imports rewrites them before it turns flat parts and
 * `*Parts` objects into the same `X.Member` form, while it can still tell
 * where a name came from: `TabsList` and `TabsParts.List` were the bare list
 * in v1 too, and keep it.
 *
 * On a later run the file is already in that form, so a member is read as v1
 * only on evidence: the file uses a member only the v1 object had, or still
 * imports a v1 name the codemod rewrites, or `package.json` asks for
 * Cerberus 1. A member only v2 has, or the namespace used as a component
 * (`<Table>`), means v2. With no evidence either way, the use is flagged.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import { guide } from '../../guide'
import type { RuleId } from '../../rules'
import type { TransformContext } from '../../types'
import { isCerberusSource } from '../cerberus-imports'
import { findReferences, lineOf, type Reference } from '../js'
import { RENAME_TABLE } from './rename-table'

/** A flag a member rewrite can raise: its rule id and message. */
interface MemberFlag {
  rule: RuleId
  message: string
}

/** What a v1 member becomes. */
interface MemberRewrite {
  /**
   * The v2 member, or `''` for the namespace itself (`Table`). The member's
   * own name when only its children changed meaning: then it needs
   * `ignoredChildren`.
   */
  to: string
  /**
   * Direct children (v1 names) that v2 reads as a part of the new
   * component instead of rendering them: the use is flagged.
   */
  partChildren?: MemberFlag & { names: string[] }
  /** A JSX use with children of its own is flagged: v1 ignored them. */
  ignoredChildren?: MemberFlag
  /** A use that isn't a JSX element or a type is flagged. */
  value?: MemberFlag
  /**
   * A JSX element renders the same either way unless it sets one of these
   * props or spreads props: otherwise it's left as it is.
   */
  onlyWith?: string[]
}

interface V1Object {
  /** The v1 object's members. */
  members: string[]
  /** v2 members the v1 object didn't have: only v2 code uses them. */
  v2Members: string[]
  /**
   * v1 members v2 doesn't have (`Tabs.Tab`): only v1 code uses them. v2/props
   * renames them, so they are evidence on the first run.
   */
  v1Only?: string[]
  rewrites: Record<string, MemberRewrite>
  url: string
}

export const V1_OBJECTS: Record<string, V1Object> = {
  Tabs: {
    members: ['List', 'Panel', 'Root', 'Tab'],
    v1Only: ['Panel', 'Tab'],
    v2Members: [
      'Content',
      'Context',
      'Indicator',
      'ListGroup',
      'RootProvider',
      'Trigger',
    ],
    url: guide('tabs'),
    rewrites: {
      // v1: `<TabsParts.List>{children}<TabsParts.Indicator /></TabsParts.List>`
      List: {
        to: 'ListGroup',
        partChildren: {
          names: ['TabsIndicator', 'TabsParts.Indicator'],
          rule: 'tabs-list-indicator',
          message:
            'v1 Tabs.List rendered this indicator and its own after it. Tabs.ListGroup reads a direct Tabs.Indicator child as props for its own indicator: keep one, or use Tabs.List with this indicator alone.',
        },
      },
    },
  },
  Table: {
    members: [
      'Body',
      'Caption',
      'Cell',
      'Footer',
      'Header',
      'HeaderCol',
      'Root',
      'Row',
      'Trigger',
    ],
    v2Members: ['El', 'Table'],
    url: guide('table'),
    rewrites: {
      // v1 `TableRootEl` is v2 `TableEl`, which is `Table` itself
      Root: {
        to: '',
        partChildren: {
          names: [
            'Caption',
            'TableParts.Caption',
            'Table.Caption',
            'TableEl',
            'TableParts.Table',
          ],
          rule: 'table-root-part-child',
          message:
            'v1 Table.Root rendered this child inside its table. <Table> reads a direct Table.Caption or Table.Table child as that part instead: move the caption to the caption prop, or use Table.Root with Table.Table inside.',
        },
        value: {
          rule: 'table-root-value',
          message:
            'v1 Table.Root was the whole table; v2 Table.Root is only the wrapping div. Use Table here, and check its children: a direct Table.Caption or Table.Table child replaces that part.',
        },
      },
    },
  },
  Carousel: {
    members: [
      'Control',
      'Item',
      'ItemGroup',
      'NextTrigger',
      'PrevTrigger',
      'Root',
    ],
    v2Members: [
      'AutoplayIndicator',
      'AutoplayTrigger',
      'Context',
      'El',
      'Indicator',
      'IndicatorGroup',
      'ProgressText',
      'RootProvider',
    ],
    url: guide('carousel'),
    rewrites: {
      // v1 `CarouselEl` is v2 `Carousel.El`, the bare root plus indicators
      Root: { to: 'El', onlyWith: ['showIndicators'] },
    },
  },
  Clipboard: {
    members: [
      'Context',
      'Control',
      'CopyText',
      'Indicator',
      'Input',
      'Label',
      'Root',
      'Trigger',
    ],
    v2Members: [
      'CopyIndicator',
      'RootProvider',
      'TriggerWithTooltip',
      'ValueText',
    ],
    url: guide('clipboard'),
    rewrites: {
      Trigger: { to: 'TriggerWithTooltip' },
      Indicator: {
        to: 'CopyIndicator',
        ignoredChildren: {
          rule: 'clipboard-indicator-children',
          message:
            'v1 Clipboard.Indicator always showed its copy icon and ignored these children. Clipboard.CopyIndicator shows them instead of the icon: remove them to keep the icon.',
        },
      },
      // v1 `CopyText` rendered "Copy" after spreading its props, so its
      // children were dropped (`v1.9.0:clipboard/copy-text.tsx`). v2
      // `Clipboard.CopyText` shows them instead (`clipboard/copy-text.tsx`).
      // Same name: only a use with children is flagged.
      CopyText: {
        to: 'CopyText',
        ignoredChildren: {
          rule: 'clipboard-copy-text-children',
          message:
            'v1 Clipboard.CopyText always showed "Copy" and ignored these children. v2 Clipboard.CopyText shows them instead: remove them to keep "Copy".',
        },
      },
    },
  },
}

/**
 * Flat parts and `*Parts` members that were the bare part in v1, with a
 * prop that only the v1 object's member read. The prop is dropped: v1
 * passed it on to the DOM, where React ignored it.
 */
const BARE_PARTS: Record<string, string[]> = {
  CarouselRoot: ['showIndicators'],
  'CarouselParts.Root': ['showIndicators'],
}

type Origin = 'v1' | 'v2' | 'unknown'

/** The major version of Cerberus React that `package.json` asks for. */
export function cerberusMajor(context: TransformContext): number | null {
  const deps = context.dependencies()
  const range = deps['@cerberus-design/react'] ?? deps['@cerberus/react']
  const match = typeof range === 'string' && /(\d+)(?:\.\d+)*/.exec(range)
  return match && !range.startsWith('workspace:') ? Number(match[1]) : null
}

/** A JSX element name as dotted parts: `C.Tabs.List` → `['C', 'Tabs', 'List']`. */
function jsxParts(name: any): string[] | null {
  if (name.type === 'JSXIdentifier') return [name.name]
  if (name.type !== 'JSXMemberExpression') return null
  const object = jsxParts(name.object)
  return object && [...object, name.property.name]
}

/**
 * The v1 name of JSX element names in a file, before v2/imports rewrites
 * it: `TabsIndicator`, `TabsParts.Indicator`, `Table.Caption`. Names under a
 * namespace import (`C.TableEl`) drop it.
 */
export function v1JsxNames(j: JSCodeshift, root: Collection) {
  const named = new Map<string, string>()
  const namespaces = new Set<string>()
  root
    .find(j.ImportDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))
    .forEach((p: ASTPath<any>) => {
      for (const s of p.node.specifiers ?? []) {
        if (s.type === 'ImportSpecifier') {
          named.set(s.local.name, s.imported.name ?? s.imported.value)
        }
        if (s.type === 'ImportNamespaceSpecifier') namespaces.add(s.local.name)
      }
    })
  return (name: any): string | undefined => {
    const parts = jsxParts(name)
    if (!parts) return undefined
    let [first, ...rest] = parts
    if (namespaces.has(first) && rest.length) {
      ;[first, ...rest] = rest
    } else {
      const imported = named.get(first)
      if (!imported) return undefined
      first = imported
    }
    return [first, ...rest].join('.')
  }
}

/**
 * Direct children as `extractParts` sees them: through fragments, and
 * through the JSX an expression child evaluates to (`{a && <X />}`,
 * `{a ? <X /> : <Y />}`, `{list.map((i) => <X />)}`, `{[<X />]}`). React
 * hands those elements to the abstraction as children too.
 */
export function directChildren(children: any[]): any[] {
  return children.flatMap((child) => {
    if (
      child.type === 'JSXFragment' ||
      (child.type === 'JSXElement' &&
        child.openingElement.name.type === 'JSXIdentifier' &&
        child.openingElement.name.name === 'Fragment')
    ) {
      return directChildren(child.children)
    }
    if (child.type === 'JSXExpressionContainer') {
      const jsx = expressionJsx(child.expression)
      if (jsx.length) return directChildren(jsx)
    }
    return [child]
  })
}

/** The JSX elements and fragments an expression can evaluate to. */
function expressionJsx(node: any): any[] {
  switch (node.type) {
    case 'JSXElement':
    case 'JSXFragment':
      return [node]
    case 'LogicalExpression':
      return [...expressionJsx(node.left), ...expressionJsx(node.right)]
    case 'ConditionalExpression':
      return [
        ...expressionJsx(node.consequent),
        ...expressionJsx(node.alternate),
      ]
    case 'ArrayExpression':
      return node.elements.flatMap((e: any) => (e ? expressionJsx(e) : []))
    case 'CallExpression': {
      // `list.map((item) => <X />)`: the callback's JSX
      const callback = node.arguments[0]
      const isMap =
        node.callee.type === 'MemberExpression' &&
        node.callee.property.name === 'map'
      return isMap && callback ? returnedJsx(callback) : []
    }
    default:
      return []
  }
}

/** The JSX a callback returns: its expression body, or its `return`s. */
function returnedJsx(fn: any): any[] {
  if (
    fn.type !== 'ArrowFunctionExpression' &&
    fn.type !== 'FunctionExpression'
  ) {
    return []
  }
  if (fn.body.type !== 'BlockStatement') return expressionJsx(fn.body)
  return fn.body.body.flatMap((statement: any) =>
    statement.type === 'ReturnStatement' && statement.argument
      ? expressionJsx(statement.argument)
      : [],
  )
}

/**
 * Whether an element has children. JSX drops whitespace-only text with a
 * line break in it, and a JSX comment, but keeps `<X> </X>`.
 */
const hasChildren = (children: any[]) =>
  children.some(
    (child) =>
      !(
        child.type === 'JSXText' &&
        child.value.trim() === '' &&
        child.value.includes('\n')
      ) &&
      !(
        child.type === 'JSXExpressionContainer' &&
        child.expression.type === 'JSXEmptyExpression'
      ),
  )

/** The member access around a path: `X.Member`, if any. */
function memberAccess(path: ASTPath<any>) {
  const node = path.parent?.node
  const isAccess =
    (((node?.type === 'MemberExpression' ||
      node?.type === 'OptionalMemberExpression') &&
      !node.computed) ||
      node?.type === 'JSXMemberExpression' ||
      node?.type === 'TSQualifiedName') &&
    path.name === (node.type === 'TSQualifiedName' ? 'left' : 'object')
  if (!isAccess) return null
  const property = node.property ?? node.right
  return {
    path: path.parent as ASTPath<any>,
    member: (property.name ?? property.value) as string,
  }
}

interface ObjectUse {
  /** The path of the object (`Tabs`, or `C.Tabs`). */
  path: ASTPath<any>
  context: Reference['context']
}

/**
 * Rewrite the members of v1 objects that changed meaning, and drop the v1
 * object-only props from bare parts. Returns whether anything changed.
 */
export function rewriteV1Objects(
  j: JSCodeshift,
  root: Collection,
  context: TransformContext,
): boolean {
  let changed = false
  const v1Name = v1JsxNames(j, root)

  // Uses of each v1 object: `Tabs` imported by name, or `C.Tabs`
  const uses = new Map<string, ObjectUse[]>()
  const add = (name: string, use: ObjectUse) =>
    uses.set(name, [...(uses.get(name) ?? []), use])
  root
    .find(j.ImportDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))
    .forEach((p: ASTPath<any>) => {
      for (const s of p.node.specifiers ?? []) {
        if (s.type === 'ImportNamespaceSpecifier') {
          for (const ref of findReferences(j, root, s.local.name)) {
            const access = memberAccess(ref.path)
            if (!access) continue
            if (V1_OBJECTS[access.member]) {
              add(access.member, { path: access.path, context: ref.context })
            }
          }
          continue
        }
        if (s.type !== 'ImportSpecifier') continue
        const imported: string = s.imported.name ?? s.imported.value
        if (!V1_OBJECTS[imported]) continue
        for (const ref of findReferences(j, root, s.local.name)) {
          if (ref.context === 'export') continue
          add(imported, { path: ref.path, context: ref.context })
        }
      }
    })

  const major = cerberusMajor(context)
  const v1Imports = importsV1Names(j, root)

  for (const [name, objectUses] of uses) {
    const object = V1_OBJECTS[name]
    const accesses = objectUses.map((use) => ({
      use,
      access: memberAccess(use.path),
    }))
    const members = new Set(
      accesses.flatMap(({ access }) => (access ? [access.member] : [])),
    )
    // `<Table>` or `Table(…)`: v1 objects weren't components
    const usedBare = accesses.some(
      ({ use, access }) =>
        !access &&
        (use.path.parent?.node?.type === 'JSXOpeningElement' ||
          (use.path.parent?.node?.type === 'CallExpression' &&
            use.path.name === 'callee')),
    )
    const origin: Origin =
      usedBare || object.v2Members.some((m) => members.has(m))
        ? 'v2'
        : v1Imports ||
            object.v1Only?.some((m) => members.has(m)) ||
            (major !== null && major < 2)
          ? 'v1'
          : major === null
            ? 'unknown'
            : 'v2'
    if (origin === 'v2') continue

    for (const { use, access } of accesses) {
      const rewrite = access && object.rewrites[access.member]
      // A closing tag follows its opening tag
      if (!access || !rewrite || isClosingName(access.path)) continue
      const from = `${name}.${access.member}`
      const to = rewrite.to ? `${name}.${rewrite.to}` : name
      const line = lineOf(access.path.node)
      const element = jsxElementOf(access.path)
      if (element && rewrite.onlyWith && !setsAny(element, rewrite.onlyWith)) {
        continue
      }

      // Same name in v2 (`Clipboard.CopyText`, with `ignoredChildren`): only
      // children changed meaning, so a use without them is the same either
      // way, and one with them gets the children flag whatever the origin
      const sameName = rewrite.to === access.member
      if (sameName && !(element && hasChildren(element.node.children ?? []))) {
        continue
      }

      if (origin === 'unknown' && !sameName) {
        context.flag(
          line,
          'v1-object-unknown',
          `v1 ${from} is ${to} in v2, where ${from} is another component. Nothing in this file or package.json says whether it's v1 code: if it is, use ${to}.`,
          object.url,
        )
        continue
      }

      if (element) {
        const children = element.node.children ?? []
        const partChild =
          rewrite.partChildren &&
          directChildren(children).find(
            (child) =>
              child.type === 'JSXElement' &&
              rewrite.partChildren?.names.includes(
                v1Name(child.openingElement.name) as string,
              ),
          )
        const flag =
          (partChild && rewrite.partChildren) ||
          (hasChildren(children) && rewrite.ignoredChildren)
        if (flag) {
          context.flag(line, flag.rule, flag.message, object.url)
          continue
        }
      } else if (rewrite.value && use.context !== 'type') {
        context.flag(
          line,
          rewrite.value.rule,
          rewrite.value.message,
          object.url,
        )
        continue
      }

      renameAccess(j, access.path, rewrite.to)
      if (element?.node.closingElement) {
        renameAccess(j, closingAccess(element), rewrite.to)
      }
      context.edit(line, from, to)
      changed = true
    }
  }

  if (dropBareProps(j, root, context, v1Name)) changed = true
  return changed
}

/**
 * Whether the file still imports a v1 name that v2/imports rewrites, by name
 * or as a member of a namespace import (`C.Thead`): evidence of v1 code.
 */
export function importsV1Names(j: JSCodeshift, root: Collection): boolean {
  let found = false
  root
    .find(j.ImportDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))
    .forEach((p: ASTPath<any>) => {
      for (const s of p.node.specifiers ?? []) {
        if (s.type === 'ImportNamespaceSpecifier') {
          for (const ref of findReferences(j, root, s.local.name)) {
            const access = memberAccess(ref.path)
            if (access && rewritable(access.member)) found = true
          }
        } else if (
          s.type === 'ImportSpecifier' &&
          rewritable(s.imported.name ?? s.imported.value)
        ) {
          found = true
        }
      }
    })
  return found
}

/** Whether v2/imports rewrites an import of this v1 name. */
function rewritable(name: string) {
  const target = RENAME_TABLE.get(name)
  return target !== undefined && target.kind !== 'flag'
}

/** Whether an element sets one of these props, or spreads props. */
const setsAny = (element: ASTPath<any>, props: string[]) =>
  element.node.openingElement.attributes.some(
    (a: any) =>
      a.type === 'JSXSpreadAttribute' ||
      (a.type === 'JSXAttribute' && props.includes(a.name.name)),
  )

const isClosingName = (access: ASTPath<any>) =>
  access.parent?.node?.type === 'JSXClosingElement'

/** The JSX element whose opening name is this member access, if any. */
function jsxElementOf(access: ASTPath<any>): ASTPath<any> | null {
  const opening = access.parent
  if (opening?.node?.type !== 'JSXOpeningElement' || access.name !== 'name') {
    return null
  }
  return opening.parent as ASTPath<any>
}

/** The member access path in an element's closing tag. */
function closingAccess(element: ASTPath<any>): ASTPath<any> {
  return element.get('closingElement', 'name')
}

/** `Tabs.List` → `Tabs.ListGroup`, or `Table.Root` → `Table` with `to: ''`. */
function renameAccess(j: JSCodeshift, access: ASTPath<any>, to: string) {
  const node = access.node
  if (!to) {
    access.replace(node.object ?? node.left)
    return
  }
  if (node.type === 'JSXMemberExpression') node.property = j.jsxIdentifier(to)
  else if (node.type === 'TSQualifiedName') node.right = j.identifier(to)
  else node.property = j.identifier(to)
}

/** `<CarouselRoot showIndicators>`: v1 ignored the prop, so drop it. */
function dropBareProps(
  j: JSCodeshift,
  root: Collection,
  context: TransformContext,
  v1Name: (name: any) => string | undefined,
): boolean {
  let changed = false
  root.find(j.JSXOpeningElement).forEach((path: ASTPath<any>) => {
    const name = v1Name(path.node.name)
    const props = name && BARE_PARTS[name]
    if (!props) return
    const before = path.node.attributes.length
    path.node.attributes = path.node.attributes.filter(
      (a: any) => !(a.type === 'JSXAttribute' && props.includes(a.name.name)),
    )
    if (path.node.attributes.length === before) return
    context.edit(lineOf(path.node), `<${name} showIndicators>`, `<${name}>`)
    changed = true
  })
  return changed
}

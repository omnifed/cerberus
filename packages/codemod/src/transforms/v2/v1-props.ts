/**
 * Props and children of v1 parts that v2 reads another way, rewritten while
 * v2/imports still sees the v1 names (`FieldLabel`, not `Field.Label`).
 * Each was checked against `git show v1.9.0:packages/react/src/components/…`
 * and the v2 component; the comment above each step says why the render
 * differs. A rewrite keeps the v1 render exactly; anything else is flagged.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import { guide } from '../../guide'
import type { TransformContext } from '../../types'
import { lineOf } from '../js'
import { meaningful, TOOLTIP_TRIGGERS } from './part-children'
import { v1JsxNames } from './v1-objects'

const FIELD_LABELS = ['FieldLabel', 'FieldParts.Label', 'Field.Label']
const STATUS_INDICATORS = ['FieldStatusIndicator', 'FieldParts.StatusIndicator']
const PAGINATION_LISTS = ['ItemList', 'CompactText']
const PAGINATION_CONTEXTS = ['PaginationContext', 'PaginationParts.Context']
/** The part children v2 `Pagination.ItemList` and `CompactList` read. */
const COMPACT_LIST_PARTS = [
  'PaginationPrevTrigger',
  'PaginationParts.PrevTrigger',
  'PaginationNextTrigger',
  'PaginationParts.NextTrigger',
]
const ITEM_LIST_PARTS = [
  ...COMPACT_LIST_PARTS,
  'PaginationItem',
  'PaginationParts.Item',
  'PaginationEllipsis',
  'PaginationParts.Ellipsis',
]
/** What v1 `ItemList` and `CompactText` read besides the pagination state. */
const PAGINATION_LIST_PROPS = ['layout', 'key']

/** A JSX attribute by name. */
const attributeOf = (opening: any, name: string) =>
  opening.attributes.find(
    (a: any) => a.type === 'JSXAttribute' && a.name.name === name,
  )

/** `true` for `x`, `x={true}`, `x="true"`; `false` for `x={false}`; else `undefined`. */
function booleanValue(attribute: any): boolean | undefined {
  const value = attribute.value
  if (value === null) return true
  if (value.type === 'StringLiteral' || value.type === 'Literal') {
    return value.value === 'true' ? true : undefined
  }
  const expression = value.expression
  return expression.type === 'BooleanLiteral' ? expression.value : undefined
}

/** Whitespace-only JSX text, which JSX drops when it has a line break. */
const isBlank = (node: any) =>
  node.type === 'JSXText' && node.value.trim() === ''

/** Whether a spread comes after this attribute, and could override it. */
const spreadAfter = (opening: any, attribute: any) =>
  opening.attributes
    .slice(opening.attributes.indexOf(attribute) + 1)
    .some((a: any) => a.type === 'JSXSpreadAttribute')

export function rewriteV1Props(
  j: JSCodeshift,
  root: Collection,
  context: TransformContext,
): boolean {
  const v1Name = v1JsxNames(j, root)
  let changed = false

  root.find(j.JSXElement).forEach((path: ASTPath<any>) => {
    const element = path.node
    const opening = element.openingElement
    const name = v1Name(opening.name)
    const line = lineOf(opening)

    // v1 `Tooltip` rendered `<TooltipParts.Trigger asChild>{children}`, so
    // a lone `TooltipTrigger` child became its trigger: Ark's `<button>`,
    // with both sets of props (`v1.9.0:tooltip/tooltip.tsx`). v2 reads the
    // child as a patch and puts its children in the trigger with `asChild`
    // (`tooltip/tooltip.tsx`). Wrapping those children in the `<button>`
    // Ark rendered, with `asChild` on the patch, renders the same button.
    // With a spread, `children` or `asChild` it isn't certain:
    // `tooltip-part-child` flags it.
    if (name === 'Tooltip') {
      const children = meaningful(element.children)
      const trigger = children[0]
      if (
        children.length !== 1 ||
        trigger.type !== 'JSXElement' ||
        !TOOLTIP_TRIGGERS.includes(
          v1Name(trigger.openingElement.name) as string,
        )
      ) {
        return
      }
      const triggerOpening = trigger.openingElement
      const triggerName = v1Name(triggerOpening.name) as string
      const certain = !triggerOpening.attributes.some(
        (a: any) =>
          a.type === 'JSXSpreadAttribute' ||
          a.name.name === 'children' ||
          a.name.name === 'asChild',
      )
      if (!certain) return
      // Children on their own lines move in a level, inside the button
      // (recast indents new lines to the trigger's own column)
      const multiline = trigger.children.some(
        (child: any) => child.type === 'JSXText' && child.value.includes('\n'),
      )
      const buttonChildren = multiline
        ? trigger.children.map((child: any) =>
            child.type === 'JSXText'
              ? j.jsxText(child.value.replaceAll('\n', '\n  '))
              : child,
          )
        : trigger.children
      const button = j.jsxElement(
        j.jsxOpeningElement(
          j.jsxIdentifier('button'),
          [],
          trigger.children.length === 0,
        ),
        trigger.children.length
          ? j.jsxClosingElement(j.jsxIdentifier('button'))
          : null,
        buttonChildren,
      )
      triggerOpening.attributes.push(j.jsxAttribute(j.jsxIdentifier('asChild')))
      if (triggerOpening.selfClosing) {
        triggerOpening.selfClosing = false
        trigger.closingElement = j.jsxClosingElement(triggerOpening.name)
      }
      trigger.children = multiline
        ? [
            j.jsxText('\n  '),
            button,
            // The original line break before the closing tag, as it was
            isBlank(trigger.children.at(-1))
              ? trigger.children.at(-1)
              : j.jsxText('\n'),
          ]
        : [button]
      context.edit(
        lineOf(triggerOpening),
        `<${triggerName}>…`,
        `<${triggerName} asChild><button>…</button>`,
      )
      changed = true
      return
    }

    // v1 `FieldLabel` turned `hideLabel` into a `css({ srOnly: true })`
    // class (`v1.9.0:field/primitives.tsx`). v2 `Field.Label` is the Ark
    // label, so `hideLabel` reaches the DOM and the label shows; the `<Field>`
    // abstraction hides its label with the `srOnly` style prop
    // (`field/field.tsx`). `Field.Label` is the v2 name: v2 has no
    // `hideLabel` there, so it's v1 code from an earlier run.
    if (FIELD_LABELS.includes(name as string)) {
      const hideLabel = attributeOf(opening, 'hideLabel')
      if (!hideLabel) return
      const value = booleanValue(hideLabel)
      if (
        value === undefined ||
        spreadAfter(opening, hideLabel) ||
        attributeOf(opening, 'srOnly')
      ) {
        context.flag(
          line,
          'field-label-hide-label',
          "v1 FieldLabel hid itself with hideLabel. v2 Field.Label passes hideLabel to the DOM and stays visible: use the srOnly style prop, as a literal (Panda can't read a variable), or render both labels and pick one.",
          guide('field'),
        )
        return
      }
      if (value) hideLabel.name = j.jsxIdentifier('srOnly')
      else opening.attributes.splice(opening.attributes.indexOf(hideLabel), 1)
      hideLabel.value = null
      context.edit(line, 'hideLabel', value ? 'srOnly' : '')
      changed = true
      return
    }

    // v1 `FieldStatusIndicator` set `aria-hidden="true"` after spreading its
    // props, so the user's was ignored (`v1.9.0:field/status-indicator.tsx`).
    // In `Field.StatusIndicatorWithIcon` the user's wins
    // (`field/status-indicator-with-icon.tsx`): drop it to keep v1's.
    if (STATUS_INDICATORS.includes(name as string)) {
      const ariaHidden = attributeOf(opening, 'aria-hidden')
      if (!ariaHidden || booleanValue(ariaHidden) === true) return
      opening.attributes.splice(opening.attributes.indexOf(ariaHidden), 1)
      context.edit(line, `<${name} aria-hidden>`, `<${name}>`)
      changed = true
      return
    }

    // v1 `ItemList` and `CompactText` rendered from the pagination state in
    // their props, read only `layout` besides, and passed nothing to the DOM
    // (`v1.9.0:pagination/item-list.tsx`, `compact.tsx`). v2
    // `Pagination.ItemList` and `CompactList` read the state from context
    // and pass every prop to their `Group` (`pagination/item-list.tsx`,
    // `compact-list.tsx`). A spread of the `PaginationParts.Context` render
    // argument is that same state: drop it. Anything else is flagged.
    if (PAGINATION_LISTS.includes(name as string)) {
      // v2 ignores children too, except its parts
      const parts = name === 'ItemList' ? ITEM_LIST_PARTS : COMPACT_LIST_PARTS
      let other = meaningful(element.children).some(
        (child) =>
          child.type === 'JSXElement' &&
          parts.includes(v1Name(child.openingElement.name) as string),
      )
      const removed: string[] = []
      opening.attributes = opening.attributes.filter((a: any) => {
        if (a.type === 'JSXSpreadAttribute') {
          if (isContextState(path, a.argument)) {
            removed.push(a.argument.name)
            return false
          }
          other = true
        } else if (!PAGINATION_LIST_PROPS.includes(a.name.name)) {
          other = true
        }
        return true
      })
      for (const state of removed) {
        context.edit(line, `<${name} {...${state}}>`, `<${name}>`)
        changed = true
      }
      if (other) {
        context.flag(
          line,
          'pagination-list-props',
          `v1 ${name} rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider.`,
          guide('pagination'),
        )
      }
    }
  })
  return changed

  /**
   * Whether a spread argument is the first parameter of a function child
   * of `PaginationParts.Context`: the context's own state.
   */
  function isContextState(path: ASTPath<any>, argument: any): boolean {
    if (argument.type !== 'Identifier') return false
    const scope = path.scope?.lookup(argument.name)
    const fn = scope?.node
    if (
      fn?.type !== 'ArrowFunctionExpression' &&
      fn?.type !== 'FunctionExpression'
    ) {
      return false
    }
    const bindings = scope.getBindings()[argument.name]
    const param = fn.params[0]
    if (bindings.length !== 1 || bindings[0].value !== param) return false
    const container = scope.path.parent?.node
    const contextElement = scope.path.parent?.parent?.node
    return (
      container?.type === 'JSXExpressionContainer' &&
      contextElement?.type === 'JSXElement' &&
      PAGINATION_CONTEXTS.includes(
        v1Name(contextElement.openingElement.name) as string,
      )
    )
  }
}

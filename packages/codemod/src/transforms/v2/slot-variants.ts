/**
 * Where a recipe variant lands, in v1 and in v2, for every component whose
 * variants style a slot other than the root.
 *
 * v1 built each part with `withSlotRecipe(Component, slot)`, which read the
 * part's own variant props and applied only that slot's styles
 * (`v1.9.0:packages/react/src/system/primitive-factory.tsx`). Nothing was
 * shared: a root's `size` styled the root slot alone, and a part without a
 * `size` got the recipe's default. A root built `withNoRecipe` (`DialogRoot`,
 * `CollapsibleRoot`) or re-exported raw from Ark (every v1 `*RootProvider`,
 * `v1.9.0:index.client.ts`) ran no recipe at all, and Panda 1 had no `size`
 * utility, so a variant there did nothing.
 *
 * v2 reads the variants on the root only and shares them with every part
 * (`withProvider` / `withRootProvider`). A part built `withContext` passes
 * them on untouched: `size` becomes Panda 2's width-and-height utility, and
 * the rest land on the DOM.
 *
 * So the codemod:
 * - drops a variant v1 ignored (on an element that styled none of the slots
 *   the variant styles): v2/imports, `ignoredVariant`;
 * - moves a part's variant to its root when every slot the variant styles
 *   needs the same value, and flags it otherwise: v2/props,
 *   `resolveSlotVariants`.
 *
 * `tests/codemod/config/slot-variants.test.ts` checks this table against the
 * v1.9.0 source (`tests/codemod/data/v1.9.0-exports.json`) and the v2
 * recipes and components.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import type { TransformContext } from '../../types'
import { lineOf, plainAttribute } from '../js'

export interface SlotVariant {
  /** The recipe slots the variant styles (the same in v1.9.0 and v2). */
  slots: readonly string[]
  /** The recipe's default value. */
  default: string
}

export interface SlotFamily {
  /** The slot recipe, as `styled-system/recipes` exports it. */
  recipe: string
  variants: Readonly<Record<string, SlotVariant>>
  /** The slot the v2 root renders. */
  rootSlot: string
  /**
   * Each v1 element (flat export, `*Parts` member or abstraction) and the
   * slots it styled with its own variant props. `[]`: none, so it ignored
   * every variant.
   */
  v1: Readonly<Record<string, readonly string[]>>
  /** The v2 roots: they take the variants and share them with the parts. */
  v2Roots: readonly string[]
  /**
   * The v2 parts built `withContext`, and their slot: they ignore their own
   * variants and take the root's.
   */
  v2Parts: Readonly<Record<string, string>>
  /**
   * The v2 abstractions that read their own variant first and fall back to
   * the root's (`Input`, `Radio`), and the slots they render with it.
   */
  v2Own?: Readonly<Record<string, readonly string[]>>
  /** Slots a root can render more than once (pin inputs, radio items). */
  multi?: readonly string[]
}

/** `{ Root: ['…'] }` → `{ DialogParts.Root: ['…'] }`. */
const members = (
  object: string,
  slots: Record<string, readonly string[]>,
): Record<string, readonly string[]> =>
  Object.fromEntries(
    Object.entries(slots).map(([member, s]) => [`${object}.${member}`, s]),
  )

const roots = (name: string, withSelf = true) => [
  ...(withSelf ? [name] : []),
  `${name}.Root`,
  `${name}.RootProvider`,
]

const DIALOG_PARTS = {
  Root: [],
  Trigger: ['trigger'],
  Backdrop: ['backdrop'],
  Positioner: ['positioner'],
  Content: ['content'],
  Heading: ['title'],
  Description: ['description'],
  CloseTrigger: [],
} as const

const COLLAPSIBLE_PARTS = {
  Root: [],
  RootProvider: [],
  Trigger: [],
  Indicator: [],
  Content: ['content'],
} as const

const FIELD_PARTS = {
  Root: ['root'],
  Label: ['label'],
  RequiredIndicator: [],
  // `field()` with no variants (`v1.9.0:field/start-indicator.tsx`, …)
  StartIndicator: [],
  StatusIndicator: [],
  Input: ['input'],
  HelperText: ['helperText'],
  ErrorText: ['errorText'],
  Textarea: ['textarea'],
} as const

const FIELDSET_PARTS = {
  Root: ['root'],
  Legend: ['legend'],
  HelperText: ['helperText'],
  ErrorText: ['errorText'],
} as const

const PIN_INPUT_PARTS = {
  Root: ['root'],
  Label: ['label'],
  Control: ['control'],
  Input: ['input'],
  HiddenInput: [],
} as const

const SELECT_PARTS = {
  Root: ['root'],
  Label: ['label'],
  Control: [],
  Trigger: ['trigger'],
  ValueText: [],
  Indicator: ['indicator'],
  ClearTrigger: [],
  Positioner: ['positioner'],
  Content: ['content'],
  ItemGroup: [],
  ItemGroupLabel: ['itemGroupLabel'],
  Item: ['item'],
  ItemText: [],
  ItemIndicator: ['itemIndicator'],
  HiddenSelect: [],
} as const

/** Flat v1 names: `{ Root: … }` → `{ DialogRoot: … }`. */
const flat = (
  prefix: string,
  slots: Record<string, readonly string[]>,
): Record<string, readonly string[]> =>
  Object.fromEntries(
    Object.entries(slots).map(([member, s]) => [`${prefix}${member}`, s]),
  )

export const SLOT_FAMILIES: Readonly<Record<string, SlotFamily>> = {
  dialog: {
    recipe: 'dialog',
    variants: { size: { slots: ['content'], default: 'md' } },
    rootSlot: 'root',
    v1: {
      ...flat('Dialog', DIALOG_PARTS),
      ...members('DialogParts', DIALOG_PARTS),
      DialogProvider: [],
      DialogRootProvider: [],
      // `<DialogContent {...props} />` (`v1.9.0:dialog/dialog.tsx`)
      Dialog: ['content'],
    },
    v2Roots: ['Dialog.Root', 'Dialog.RootProvider'],
    // v2 `Dialog` passes its props to `Dialog.Content` (`dialog/dialog.tsx`)
    v2Parts: { Dialog: 'content', 'Dialog.Content': 'content' },
  },
  collapsible: {
    recipe: 'collapsible',
    variants: { effect: { slots: ['content'], default: 'expandIn' } },
    rootSlot: 'root',
    v1: {
      ...flat('Collapsible', COLLAPSIBLE_PARTS),
      ...members('Collapsible', COLLAPSIBLE_PARTS),
    },
    v2Roots: roots('Collapsible'),
    v2Parts: { 'Collapsible.Content': 'content' },
  },
  field: {
    recipe: 'field',
    variants: { size: { slots: ['input'], default: 'lg' } },
    rootSlot: 'root',
    v1: {
      ...flat('Field', FIELD_PARTS),
      ...members('FieldParts', FIELD_PARTS),
      FieldInputRoot: ['inputRoot'],
      FieldRootProvider: [],
      // `<FieldRoot {...rootProps}>` (`v1.9.0:field/field.tsx`)
      Field: ['root'],
      // `CerberusFieldInput` passes `size` to `FieldInput` (`field/input.tsx`)
      Input: ['input'],
      Textarea: ['textarea'],
    },
    v2Roots: roots('Field'),
    v2Parts: { 'Field.Input': 'input' },
    // v2 `Input` styles its input with its own `size` (`field/input-group.tsx`)
    v2Own: { Input: ['input'] },
  },
  fieldset: {
    recipe: 'fieldset',
    variants: {
      usage: { slots: ['helperText', 'legend'], default: 'fieldGroup' },
    },
    rootSlot: 'root',
    v1: {
      ...flat('Fieldset', FIELDSET_PARTS),
      ...members('FieldsetParts', FIELDSET_PARTS),
      FieldsetRootProvider: [],
      // `usage` on its legend and helper text (`v1.9.0:fieldset/fieldset.tsx`)
      Fieldset: ['root', 'legend', 'helperText'],
    },
    v2Roots: roots('Fieldset'),
    v2Parts: {
      'Fieldset.Legend': 'legend',
      'Fieldset.HelperText': 'helperText',
    },
  },
  pinInput: {
    recipe: 'pinInput',
    variants: { size: { slots: ['input', 'root'], default: 'lg' } },
    rootSlot: 'root',
    v1: {
      ...flat('PinInput', PIN_INPUT_PARTS),
      ...members('PinInputParts', PIN_INPUT_PARTS),
      PinInputRootProvider: [],
      // `size` on its root and every input (`v1.9.0:pin-input/input.tsx`)
      PinInput: ['root', 'input'],
    },
    v2Roots: roots('PinInput'),
    v2Parts: { 'PinInput.Input': 'input' },
    multi: ['input'],
  },
  radioGroup: {
    recipe: 'radioGroup',
    variants: {
      orientation: { slots: ['root'], default: 'horizontal' },
      size: { slots: ['itemControl', 'itemText'], default: 'sm' },
    },
    rootSlot: 'root',
    v1: {
      RadioGroupRoot: ['root'],
      RadioGroup: ['root'],
      RadioGroupRootProvider: [],
      RadioGroupLabel: ['label'],
      RadioGroupIndicator: ['indicator'],
      RadioGroupItem: ['item'],
      RadioGroupItemText: ['itemText'],
      RadioGroupItemControl: ['itemControl'],
      // `size` on its control and text, the rest on the item
      // (`v1.9.0:radio/radio.tsx`)
      Radio: ['itemControl', 'itemText'],
    },
    v2Roots: roots('RadioGroup'),
    v2Parts: {
      'RadioGroup.ItemControl': 'itemControl',
      'RadioGroup.ItemText': 'itemText',
    },
    // v2 `Radio` styles its control and text with its own `size`
    // (`radio/radio.tsx`)
    v2Own: { Radio: ['itemControl', 'itemText'] },
    multi: ['itemControl', 'itemText'],
  },
  ratingGroup: {
    recipe: 'ratingGroup',
    variants: {
      palette: { slots: ['item'], default: 'action' },
      orientation: { slots: ['root'], default: 'vertical' },
      size: { slots: ['root'], default: 'sm' },
    },
    rootSlot: 'root',
    v1: {
      RatingRoot: ['root'],
      RatingGroupRootProvider: [],
      RatingLabel: ['label'],
      RatingControl: ['control'],
      RatingItem: ['item'],
      // `palette` on every item, the rest on the root
      // (`v1.9.0:rating/rating.tsx`)
      Rating: ['root', 'item'],
    },
    v2Roots: roots('Rating'),
    v2Parts: { 'Rating.Item': 'item' },
    multi: ['item'],
  },
  select: {
    recipe: 'select',
    variants: { size: { slots: ['content', 'root'], default: 'md' } },
    rootSlot: 'root',
    v1: {
      ...flat('Select', SELECT_PARTS),
      ...members('SelectParts', SELECT_PARTS),
      SelectRootProvider: [],
      // `size` on its root and content (`v1.9.0:select/select.tsx`)
      Select: ['root', 'content'],
    },
    v2Roots: roots('Select'),
    v2Parts: { 'Select.Content': 'content' },
  },
}

/**
 * The flat v1 names that v2 exports too, with the same meaning: a file that
 * uses one may already be v2 code. Dotted names are the same when the
 * object isn't a v1 `*Parts` (`Collapsible.Root`).
 */
const V2_FLAT = new Set([
  'Dialog',
  'Field',
  'Input',
  'Textarea',
  'Fieldset',
  'PinInput',
  'RadioGroup',
  'Radio',
  'Rating',
  'Select',
])

/** Whether a v1 element name also names the same v2 component. */
export const sharedWithV2 = (name: string) =>
  name.includes('.') ? !name.split('.')[0].endsWith('Parts') : V2_FLAT.has(name)

/** v1 element name → its family, for the names `SLOT_FAMILIES` lists. */
const V1_FAMILY = new Map<string, SlotFamily>(
  Object.values(SLOT_FAMILIES).flatMap((family) =>
    Object.keys(family.v1).map((name) => [name, family] as const),
  ),
)

/**
 * Whether v1 ignored `prop` on the v1 element `name`: the prop is one of its
 * recipe's variants, and the element styled none of the slots that variant
 * styles. Its value doesn't matter: v1 ignored any.
 */
export function ignoredVariant(name: string, prop: string): boolean {
  const family = V1_FAMILY.get(name)
  const variant = family?.variants[prop]
  if (!family || !variant) return false
  return !family.v1[name].some((slot) => variant.slots.includes(slot))
}

/** What `resolveSlotVariants` needs from v2/props. */
export interface SlotVariantHelpers {
  j: JSCodeshift
  context: TransformContext
  /** The v2 name of an element, or `null` when it isn't Cerberus. */
  nameOf: (path: ASTPath<any>) => string | null
  /** Whether an element name is plain markup or a `styled-system/jsx` one. */
  isMarkup: (path: ASTPath<any>) => boolean
  /** The guide link for a family's flags. */
  url: (family: SlotFamily) => string
}

const UNKNOWN = '\0unknown'

const attributeOf = (element: any, key: string) =>
  element.openingElement.attributes.find(
    (a: any) => a.type === 'JSXAttribute' && a.name.name === key,
  )

const hasSpread = (element: any) =>
  element.openingElement.attributes.some(
    (a: any) => a.type === 'JSXSpreadAttribute',
  )

/** Whether a spread after the attribute can override it. */
const spreadAfter = (element: any, attribute: any) => {
  const attributes: any[] = element.openingElement.attributes
  return attributes
    .slice(attributes.indexOf(attribute) + 1)
    .some((a) => a.type === 'JSXSpreadAttribute')
}

/**
 * Move a part's variant to its root when that keeps the v1 render, and flag
 * it when it can't. v1 styled each slot with the variant of the element that
 * rendered it, or the default; v2 styles every slot with the root's. So the
 * move is exact when every slot the variant styles, in this root, needs the
 * same value:
 * - the root's own, when it sets one, or the default when the root renders a
 *   slot the variant styles (`Select.Root`) and sets none;
 * - each part's own, or the default when it sets none;
 * - the default, for a slot rendered elsewhere: one that isn't in this JSX,
 *   or that can render more than once (`PinInput.Input`), when the root's
 *   children include a component or an expression that could render it.
 *
 * Values match when they're the same literal, or the same source text
 * (`size={size}` on both). A spread that can set the variant matches none.
 * A part with no root in the same JSX is flagged `variant-root-missing`; a
 * root whose slots need different values, `variant-root-conflict`.
 */
export function resolveSlotVariants(
  root: Collection,
  helpers: SlotVariantHelpers,
): boolean {
  const { j, context, nameOf, isMarkup, url } = helpers
  const rootFamily = new Map<string, SlotFamily>()
  const partFamily = new Map<string, SlotFamily>()
  for (const family of Object.values(SLOT_FAMILIES)) {
    for (const name of family.v2Roots) rootFamily.set(name, family)
    for (const name of Object.keys(family.v2Parts)) {
      partFamily.set(name, family)
    }
  }
  let changed = false

  /** A value's key: `'md'`, `{'md'}` and `` {`md`} `` are the same. */
  const valueKey = (element: any, attribute: any): string => {
    if (spreadAfter(element, attribute)) return UNKNOWN
    const value = attribute.value
    if (value === null) return 'expr:true'
    const node =
      value.type === 'JSXExpressionContainer' ? value.expression : value
    if (node.type === 'StringLiteral' || node.type === 'Literal') {
      if (typeof node.value === 'string') return `str:${node.value}`
    }
    if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
      return `str:${node.quasis[0].value.cooked}`
    }
    return `expr:${j(node).toSource()}`
  }

  /** The nearest enclosing root of the family, or `null`. */
  const rootOf = (path: ASTPath<any>, family: SlotFamily) => {
    for (let parent = path.parent; parent; parent = parent.parent) {
      if (
        parent.node.type === 'JSXElement' &&
        rootFamily.get(nameOf(parent) as string) === family
      ) {
        return parent
      }
    }
    return null
  }

  /**
   * Whether something in the root's JSX could render a part we can't see:
   * a component that isn't Cerberus or markup, or an expression with no JSX
   * in it (`{children}`, `{renderItems()}`). What a styled part holds
   * (`<RadioGroup.ItemText>{label}</…>`) is its content, not more parts.
   */
  const isOpen = (rootPath: ASTPath<any>, family: SlotFamily) => {
    const inPart = (path: ASTPath<any>) => {
      for (let p = path.parent; p && p !== rootPath; p = p.parent) {
        if (p.node.type !== 'JSXElement') continue
        const name = nameOf(p) as string
        if (family.v2Parts[name] || family.v2Own?.[name]) return true
      }
      return false
    }
    const scope = j(rootPath)
    const component = scope
      .find(j.JSXElement)
      .some(
        (p: ASTPath<any>) =>
          p !== rootPath && nameOf(p) === null && !isMarkup(p) && !inPart(p),
      )
    if (component) return true
    return scope.find(j.JSXExpressionContainer).some((p: ASTPath<any>) => {
      if (inPart(p)) return false
      const expression = p.node.expression
      if (expression.type === 'JSXEmptyExpression') return false
      if (p.parent.node.type === 'JSXAttribute') return false
      if (
        [
          'StringLiteral',
          'NumericLiteral',
          'Literal',
          'TemplateLiteral',
        ].includes(expression.type)
      ) {
        return false
      }
      return j(p).find(j.JSXElement).size() === 0
    })
  }

  root.find(j.JSXElement).forEach((rootPath: ASTPath<any>) => {
    const rootName = nameOf(rootPath)
    const family = rootName ? rootFamily.get(rootName) : undefined
    if (!family || !rootName) return
    const members = j(rootPath)
      .find(j.JSXElement)
      .filter(
        (p: ASTPath<any>) => p !== rootPath && rootOf(p, family) === rootPath,
      )
      .paths() as ASTPath<any>[]
    let open: boolean | undefined

    for (const [key, variant] of Object.entries(family.variants)) {
      const moving = members.filter((p) => {
        const slot = family.v2Parts[nameOf(p) as string]
        return (
          slot !== undefined &&
          variant.slots.includes(slot) &&
          attributeOf(p.node, key)
        )
      })
      if (moving.length === 0) continue

      const needs: string[] = []
      const fallback = `str:${variant.default}`
      const rootAttribute = attributeOf(rootPath.node, key)
      const seen = new Set<string>()
      if (variant.slots.includes(family.rootSlot)) {
        seen.add(family.rootSlot)
        needs.push(
          rootAttribute
            ? valueKey(rootPath.node, rootAttribute)
            : hasSpread(rootPath.node)
              ? UNKNOWN
              : fallback,
        )
      } else if (rootAttribute) {
        // A v2 root's own (v2/imports dropped the ones v1 ignored)
        needs.push(valueKey(rootPath.node, rootAttribute))
      }
      for (const member of members) {
        const name = nameOf(member) as string
        const slot = family.v2Parts[name]
        const own = family.v2Own?.[name]?.filter((s) =>
          variant.slots.includes(s),
        )
        const attribute = attributeOf(member.node, key)
        const unset = hasSpread(member.node) ? UNKNOWN : fallback
        if (slot !== undefined && variant.slots.includes(slot)) {
          seen.add(slot)
          needs.push(attribute ? valueKey(member.node, attribute) : unset)
        } else if (own?.length) {
          for (const s of own) seen.add(s)
          // It keeps its own value in v2; without one it takes the root's
          if (!attribute) needs.push(unset)
        }
      }
      const hidden = variant.slots.some(
        (slot) =>
          slot !== family.rootSlot &&
          (!seen.has(slot) || family.multi?.includes(slot)),
      )
      if (hidden && (open ??= isOpen(rootPath, family))) needs.push(fallback)

      const first = moving[0]
      const firstName = nameOf(first) as string
      const values = new Set(needs)
      if (values.size !== 1 || values.has(UNKNOWN)) {
        context.flag(
          lineOf(first.node.openingElement),
          'variant-root-conflict',
          rootAttribute
            ? `${key} moved from <${firstName}> to <${rootName}> in v2, and the ${rootName} already sets it: keep one.`
            : `${key} moved from <${firstName}> to <${rootName}> in v2, which gives every part one ${key}: v1 styled these parts with different ones (or a spread may set it), so pick one.`,
          url(family),
        )
        continue
      }
      for (const part of moving) {
        const attributes: any[] = part.node.openingElement.attributes
        const attribute = attributeOf(part.node, key)
        attributes.splice(attributes.indexOf(attribute), 1)
        if (part === first && !rootAttribute) {
          rootPath.node.openingElement.attributes.push(
            plainAttribute(j, attribute),
          )
        }
        context.edit(
          lineOf(part.node.openingElement),
          `<${nameOf(part)} ${key}>`,
          `<${rootName} ${key}>`,
        )
      }
      changed = true
    }
  })

  // A part with no root in the same JSX
  root.find(j.JSXElement).forEach((path: ASTPath<any>) => {
    const name = nameOf(path)
    const family = name ? partFamily.get(name) : undefined
    if (!family || !name || rootOf(path, family)) return
    const slot = family.v2Parts[name]
    for (const [key, variant] of Object.entries(family.variants)) {
      if (!variant.slots.includes(slot) || !attributeOf(path.node, key))
        continue
      const rootName = family.v2Roots.find((r) => r.endsWith('.Root')) as string
      context.flag(
        lineOf(path.node.openingElement),
        'variant-root-missing',
        `${key} moved from <${name}> to <${rootName}> in v2: move it to the ${rootName} around this ${name}.`,
        url(family),
      )
    }
  })
  return changed
}

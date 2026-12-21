/**
 * `v2/props`: component props and parts that changed (guide §4, §6, §7).
 *
 * Rewrites:
 * - `shape="default"` → `shape="squared"` on `Button` and `SplitButton`
 * - `Tabs.Tab`/`Tabs.Panel` → `Tabs.Trigger`/`Tabs.Content`
 * - `DialogProvider` → `Dialog.Root`
 * - `<Text as="h1">` → `<cerberus.h1>` when `as` is a string literal
 * - Variants that moved to the root (§6): `size` from `<Dialog>` to the
 *   enclosing `Dialog.Root`, `effect` from `Collapsible.Content` to
 *   `Collapsible.Root`, and the other parts' variants, when every slot the
 *   variant styles keeps its v1 value (`slot-variants.ts`)
 * - `Slider.Thumbs` and `Slider.Marks` lose the props v2 reads from the root
 *   (`value`, `direction`)
 * - A literal Tooltip `positioning` object without `placement` gets
 *   `placement: 'bottom'`, v1's
 *
 * Flags: `<Text as>` with any other value, `CircularProgress` `bgStyle`,
 * `Accordion.ItemGroup` without `value`, Tag palette, shape and usage
 * combinations v2 doesn't have (or can't rule out), a moved variant with no
 * root in the same JSX (or whose slots v1 styled with different values),
 * `Slider.Thumbs`
 * `usage`, and a Tooltip `positioning` that may lack `placement`.
 *
 * The members of v1 objects that changed meaning (`Carousel.Root`,
 * `Table.Root`, `Tabs.List`, `Clipboard.Trigger`) are v2/imports' job: only
 * it can tell them from the flat parts it rewrites into the same form.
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
  plainAttribute,
  printableChildren,
  quotedString,
  removeStatement,
} from '../js'
import { PROP_MEMBER_RENAMES, RENAME_TABLE, type Target } from './rename-table'
import { resolveSlotVariants } from './slot-variants'
import { cerberusMajor, directChildren, importsV1Names } from './v1-objects'

const PROPS_TABLE: ReadonlyMap<string, Target> = new Map([
  ['DialogProvider', RENAME_TABLE.get('DialogProvider') as Target],
])

const PROPS_URL = guide('7-prop-and-variant-changes')
const DIALOG_URL = guide('dialog')
const PART_VARIANTS_URL = guide('variant-props-on-parts')
const SLIDER_URL = guide('slider')
const TOOLTIP_URL = guide('tooltip')
/** Props v1 `Slider.Thumbs` and `Slider.Marks` took that v2 reads from the root. */
const SLIDER_DROPPED: Readonly<Record<string, readonly string[]>> = {
  'Slider.Thumbs': ['value', 'direction'],
  'Slider.Marks': ['direction'],
}
const TEXT_URL = guide('text-is-deprecated')
/**
 * The palettes of a closable `Tag` (`closableTag` recipe). v1 closable tags
 * used the filled `tag` recipe, so none had `action` (#2929).
 */
const CLOSABLE_PALETTES = new Set(['secondaryAction', 'page', 'danger'])
const CLOSABLE_PALETTE_LIST = 'secondaryAction, page or danger'
/** The v2 Table parts, which v1 had with their own (ignored) variants. */
const TABLE_PARTS = new Set(
  [
    'Table',
    'Caption',
    'Header',
    'HeaderCol',
    'Body',
    'Row',
    'Cell',
    'Footer',
    'Trigger',
  ].map((part) => `Table.${part}`),
)

/**
 * Whether an expression is always truthy or always nullish, so v1's truthy
 * check and v2's nullish one read it the same way: JSX, a non-empty string,
 * a non-zero number, `null`, `undefined`, and choices between those.
 */
function truthyOrNullish(node: any): boolean {
  switch (node.type) {
    case 'JSXElement':
    case 'JSXFragment':
    case 'NullLiteral':
      return true
    case 'StringLiteral':
    case 'NumericLiteral':
      return Boolean(node.value)
    case 'Identifier':
      return node.name === 'undefined'
    case 'TSAsExpression':
    case 'TSNonNullExpression':
    case 'TSSatisfiesExpression':
      return truthyOrNullish(node.expression)
    case 'ConditionalExpression':
      return truthyOrNullish(node.consequent) && truthyOrNullish(node.alternate)
    case 'LogicalExpression':
      // `a || b` is `a` when truthy, else `b`; `a ?? b` can be either
      return node.operator === '||'
        ? truthyOrNullish(node.right)
        : node.operator === '??' &&
            truthyOrNullish(node.left) &&
            truthyOrNullish(node.right)
    default:
      return false
  }
}
const HTML_ELEMENT = /^[a-z][a-z0-9]*$/
/** `styled-system/recipes` or one of its files, from any folder. */
const RECIPES = /(?:^|\/)styled-system\/recipes(?:\/[\w.-]+)?$/
/** `styled-system/jsx` or one of its files, from any folder. */
const STYLED_JSX = /(?:^|\/)styled-system\/jsx(?:\/[\w.-]+)?$/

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
    summary: 'Button shape, Tabs, Dialog, Text as → cerberus.*',
    sections: [
      '7-prop-and-variant-changes',
      'text-is-deprecated',
      'dialog',
      'variant-props-on-parts',
      'slider',
      'tooltip',
    ],
    description:
      'shape="default" → "squared", Tabs.Tab/Panel → Trigger/Content, DialogProvider → Dialog.Root, <Text as> → cerberus.<el>, variants moved to the root, Tooltip positioning keeps v1 placement, flags changed props',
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

    const nameOf = (path: ASTPath<any>): string | null => {
      const parts = jsxName(path.node.openingElement.name)
      return parts && resolve(parts)
    }
    const attributeOf = (element: any, key: string) =>
      element.openingElement.attributes.find(
        (a: any) => a.type === 'JSXAttribute' && a.name.name === key,
      )

    /**
     * Move a variant from a part to its nearest enclosing root in the same
     * JSX (§6): `<Dialog size>` → `<Dialog.Root size>`. `<Name>.RootProvider`
     * takes the variants too. Flags it when there is no root there, or the
     * root already sets it. With `sameIsFine`, a part that sets the root's
     * own literal value just drops it (several `Accordion.ItemGroup`s with
     * one size).
     */
    const moveToRoot = (
      path: ASTPath<any>,
      key: string,
      part: string,
      rootName: string,
      url: string,
      options: { roots?: string[]; sameIsFine?: boolean } = {},
    ) => {
      const attribute = attributeOf(path.node, key)
      if (!attribute) return
      const line = lineOf(path.node.openingElement)
      let parent = path.parent
      const roots = options.roots ?? [rootName, `${rootName}Provider`]
      while (
        parent &&
        !(
          parent.node.type === 'JSXElement' &&
          roots.includes(nameOf(parent) as string)
        )
      ) {
        parent = parent.parent
      }
      if (!parent) {
        context.flag(
          line,
          'variant-root-missing',
          `${key} moved from <${part}> to <${rootName}> in v2: move it to the ${rootName} around this ${part}.`,
          url,
        )
        return
      }
      const existing = attributeOf(parent.node, key)
      const value = staticValue(attribute)
      if (
        existing &&
        options.sameIsFine &&
        typeof value === 'string' &&
        staticValue(existing) === value
      ) {
        const attributes: any[] = path.node.openingElement.attributes
        attributes.splice(attributes.indexOf(attribute), 1)
        context.edit(line, `<${part} ${key}>`, `<${nameOf(parent)} ${key}>`)
        changed = true
        return
      }
      if (existing) {
        context.flag(
          line,
          'variant-root-conflict',
          `${key} moved from <${part}> to <${rootName}> in v2, and the ${rootName} already sets it: keep one.`,
          url,
        )
        return
      }
      const attributes: any[] = path.node.openingElement.attributes
      attributes.splice(attributes.indexOf(attribute), 1)
      parent.node.openingElement.attributes.push(plainAttribute(j, attribute))
      context.edit(line, `<${part} ${key}>`, `<${nameOf(parent)} ${key}>`)
      changed = true
    }

    /**
     * `icon` is deprecated on v2 `Admonition`: `icon={X}` becomes an
     * `<Admonition.Indicator>{X}</Admonition.Indicator>` child. v1 rendered
     * its indicator with the icon when it was truthy and the palette avatar
     * otherwise (`v1.9.0:admonition/admonition.tsx`). v2 reads a direct
     * Indicator child's children first, then `icon`, and shows the avatar
     * when both are nullish, wherever the child sits (`admonition/admonition.tsx`).
     * So an icon that's always truthy, or nullish, renders the same either
     * way. Flagged: an icon that can be `false`, `0` or `''` (an empty
     * indicator in v2), an Indicator child already there (it wins), a
     * spread (it can set `icon` or `children`) or a `children` prop (the new
     * child would replace it).
     */
    const rewriteAdmonitionIcon = (
      path: ASTPath<any>,
      icon: any,
      line: number,
    ) => {
      const element = path.node
      const opening = element.openingElement
      const value = icon.value
      const expression =
        value === null
          ? null
          : value.type === 'JSXExpressionContainer'
            ? value.expression
            : value
      const indicatorChild = directChildren(element.children ?? []).some(
        (child: any) =>
          child.type === 'JSXElement' &&
          nameOf({ node: child } as ASTPath<any>) === 'Admonition.Indicator',
      )
      const blocked =
        indicatorChild ||
        !expression ||
        !truthyOrNullish(expression) ||
        opening.attributes.some(
          (a: any) =>
            a.type === 'JSXSpreadAttribute' ||
            (a.type === 'JSXAttribute' && a.name.name === 'children'),
        )
      if (blocked) {
        context.flag(
          line,
          'admonition-icon',
          indicatorChild
            ? 'Admonition icon is deprecated in v2, and this Admonition already has an <Admonition.Indicator> child, whose children v2 shows instead of the icon: move the icon into that child.'
            : "Admonition icon is deprecated in v2: pass an <Admonition.Indicator> child with the icon instead. v1 showed the palette avatar for a falsy icon, and v2 shows false, 0 or '' as an empty indicator, so render the child only when there's an icon.",
          PROPS_URL,
        )
        return
      }
      const indicatorName = dotted(
        j,
        [...(jsxName(opening.name) as string[]), 'Indicator'],
        'jsx',
      )
      const child =
        expression.type === 'JSXElement' || expression.type === 'JSXFragment'
          ? expression
          : j.jsxExpressionContainer(expression)
      // An icon over several lines gets lines of its own in the child
      const multiline =
        expression.loc && expression.loc.start.line !== expression.loc.end.line
      const indicator = j.jsxElement(
        j.jsxOpeningElement(indicatorName, []),
        j.jsxClosingElement(indicatorName),
        multiline ? [j.jsxText('\n'), child, j.jsxText('\n')] : [child],
      )
      opening.attributes.splice(opening.attributes.indexOf(icon), 1)
      // First, on its own line when the children are on their own lines
      const first = element.children?.[0]
      const lineBreak =
        first?.type === 'JSXText' && /^\s*\n/.test(first.value)
          ? (first.value.match(/^\s*\n[ \t]*/) as RegExpMatchArray)[0]
          : null
      if (opening.selfClosing) {
        opening.selfClosing = false
        element.closingElement = j.jsxClosingElement(opening.name)
      }
      const children = printableChildren(j, element.children ?? [])
      element.children = lineBreak
        ? [j.jsxText(lineBreak), indicator, ...children]
        : [indicator, ...children]
      const label = (jsxName(opening.name) as string[]).join('.')
      context.edit(line, `<${label} icon>`, `<${label}.Indicator>`)
      changed = true
    }

    // Variants on parts that styled their own slot in v1 (§6): `size` from
    // `<Dialog>` to the enclosing `Dialog.Root`, `effect` from
    // `Collapsible.Content` to `Collapsible.Root`, and the other parts v2
    // builds `withContext` (`slot-variants.ts`)
    const jsxLocals = new Set<string>()
    root
      .find(j.ImportDeclaration)
      .filter((p: ASTPath<any>) =>
        STYLED_JSX.test(p.node.source.value as string),
      )
      .forEach((p: ASTPath<any>) => {
        for (const s of p.node.specifiers ?? []) jsxLocals.add(s.local.name)
      })
    if (
      resolveSlotVariants(root, {
        j,
        context,
        nameOf,
        isMarkup: (p) => {
          const parts = jsxName(p.node.openingElement.name)
          return (
            parts !== null &&
            (HTML_ELEMENT.test(parts[0]) || jsxLocals.has(parts[0]))
          )
        },
        url: (family) =>
          family.recipe === 'dialog' ? DIALOG_URL : PART_VARIANTS_URL,
      })
    ) {
      changed = true
    }

    // `Tag` is a v1 and a v2 name: a v1 import in the file, or Cerberus 1 in
    // package.json, makes it v1 code; Cerberus 2 and no v1 import, v2 code
    let origin: 'v1' | 'v2' | 'unknown' | undefined
    const originOf = () => {
      if (origin === undefined) {
        const major = cerberusMajor(context)
        origin =
          importsV1Names(j, root) || (major !== null && major < 2)
            ? 'v1'
            : major !== null
              ? 'v2'
              : 'unknown'
      }
      return origin
    }
    const isV1 = () => originOf() === 'v1'
    const isV2 = () => originOf() === 'v2'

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

      // v1 Table parts split off `decoration` and `size`, which style only
      // the root slot, so they did nothing there
      // (`v1.9.0:panda-preset/…/slots/table.ts`). v2 parts don't take
      // `decoration`, and read `size` as Panda's width and height: both move
      // to the Table, where the part's author meant them.
      if (TABLE_PARTS.has(name)) {
        for (const key of ['decoration', 'size']) {
          moveToRoot(path, key, name, 'Table', PART_VARIANTS_URL, {
            roots: ['Table', 'Table.Root'],
            sameIsFine: true,
          })
        }
      }

      if (name === 'Accordion.ItemGroup') {
        moveToRoot(
          path,
          'size',
          'Accordion.ItemGroup',
          'Accordion',
          PROPS_URL,
          {
            roots: ['Accordion', 'Accordion.Root', 'Accordion.RootProvider'],
            sameIsFine: true,
          },
        )
      }
      if (name === 'Admonition' && attribute('icon')) {
        rewriteAdmonitionIcon(path, attribute('icon'), line)
      }

      for (const key of SLIDER_DROPPED[name] ?? []) {
        const dropped = attribute(key)
        if (!dropped) continue
        attributes.splice(attributes.indexOf(dropped), 1)
        context.edit(line, `<${name} ${key}>`, `<${name}>`)
        changed = true
      }
      if (name === 'Slider.Thumbs' && attribute('usage')) {
        context.flag(
          line,
          'slider-thumbs-usage',
          'Slider.Thumbs takes no usage in v2: set usage on the Slider root.',
          SLIDER_URL,
        )
      }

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
            'text-as-dynamic',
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
            'text-cerberus-clash',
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

      // v1 Tooltip set `positioning={{ placement: props.positioning || 'top' }}`
      // and then spread its props, so a `positioning` object replaced it
      // and Ark's `bottom` applied (`v1.9.0:tooltip/tooltip.tsx`). v2 merges
      // it: `{ placement: 'top', ...positioning }` (`tooltip/tooltip.tsx`).
      // A literal object without `placement` gets v1's `bottom`; one that
      // could hold it (a spread) or isn't a literal is flagged.
      if (name === 'Tooltip') {
        const positioning = attribute('positioning')
        const value = positioning?.value
        const object =
          value?.type === 'JSXExpressionContainer' &&
          value.expression.type === 'ObjectExpression'
            ? value.expression
            : null
        const hasPlacement = object?.properties.some(
          (p: any) =>
            (p.type === 'ObjectProperty' || p.type === 'Property') &&
            !p.computed &&
            (p.key.name ?? p.key.value) === 'placement',
        )
        const certain =
          object &&
          !object.properties.some((p: any) => p.type === 'SpreadElement')
        // With a placement, it renders as v1 did
        if (positioning && !hasPlacement && certain) {
          object.properties.unshift(
            j.objectProperty(
              j.identifier('placement'),
              j.stringLiteral('bottom'),
            ),
          )
          context.edit(
            line,
            'positioning={{ … }}',
            "positioning={{ placement: 'bottom', … }}",
          )
          changed = true
        } else if (positioning && !hasPlacement) {
          context.flag(
            line,
            'tooltip-positioning-placement',
            "v1 Tooltip used positioning as given, so without a placement Ark's bottom applied. v2 Tooltip adds placement: 'top' unless positioning sets one, and this positioning isn't a literal object the codemod can check: set placement in it (bottom keeps the v1 position).",
            TOOLTIP_URL,
          )
        }
      }

      if (name === 'CircularProgress' && attribute('bgStyle')) {
        context.flag(
          line,
          'circular-progress-bg-style',
          'bgStyle was removed from CircularProgress: use usage="filled" or usage="transparent".',
          PROPS_URL,
        )
      }

      if (name === 'Accordion.ItemGroup' && !attribute('value') && !hasSpread) {
        context.flag(
          line,
          'accordion-item-group-value',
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
            'tag-closable-shape',
            'Closable tags (with onClick) have no shape in v2.',
            PROPS_URL,
          )
        }
        // v1 closable tags rendered `page` as `secondaryAction`
        // (`v1.9.0:tag/closable.tsx`); v2 has a neutral `page` closable tag.
        // In v1 code, keep v1's render; in code of unknown origin, flag it.
        if (closable && palette === 'page') {
          if (isV1()) {
            const found = attribute('palette')
            found.value = j.jsxExpressionContainer(
              j.stringLiteral('secondaryAction'),
            )
            plainAttribute(j, found)
            context.edit(
              line,
              '<Tag onClick palette="page">',
              '<Tag onClick palette="secondaryAction">',
            )
            changed = true
          } else if (!isV2()) {
            context.flag(
              line,
              'tag-closable-palette',
              'v1 rendered a closable page Tag as secondaryAction; v2 has a neutral page closable tag. Use palette="secondaryAction" to keep the v1 look.',
              PROPS_URL,
            )
          }
        } else if (
          closable &&
          typeof palette === 'string' &&
          !CLOSABLE_PALETTES.has(palette)
        ) {
          context.flag(
            line,
            'tag-closable-palette',
            `Closable tags take palette ${CLOSABLE_PALETTE_LIST} in v2, not ${palette}.`,
            PROPS_URL,
          )
        }
        // A closable palette that isn't a literal can't be checked: flag it,
        // since it could be one v2 doesn't have, or page, which v1 rendered
        // as secondaryAction. Filled and outlined tags take every palette v1
        // had.
        if (closable && palette === undefined && attribute('palette')) {
          context.flag(
            line,
            'tag-palette-dynamic',
            `Tag palette isn't a literal: closable tags (with onClick) take only ${CLOSABLE_PALETTE_LIST} in v2, and v1 rendered page as secondaryAction.`,
            PROPS_URL,
          )
        }
        // `usage` is optional on a gradient tag: only one that's set, or a
        // spread that could set it, can be something other than outlined
        if (
          attribute('gradient') &&
          (attribute('usage') || hasSpread) &&
          usage !== 'outlined'
        ) {
          context.flag(
            line,
            'tag-gradient-usage',
            typeof usage === 'string'
              ? 'Gradient tags take only usage="outlined" in v2.'
              : attribute('usage')
                ? 'Gradient tags take only usage="outlined" in v2, and this usage isn\'t a literal: check it.'
                : 'Gradient tags take only usage="outlined" in v2, and the spread here can set usage: check it.',
            PROPS_URL,
          )
        }
      }
    })

    // The fileStatus recipe has no status variant: the root sets data-status
    root
      .find(j.ImportDeclaration)
      .filter((p: ASTPath<any>) => RECIPES.test(p.node.source.value))
      .forEach((p: ASTPath<any>) => {
        for (const specifier of p.node.specifiers ?? []) {
          if (
            specifier.type !== 'ImportSpecifier' ||
            specifier.imported.name !== 'fileStatus'
          ) {
            continue
          }
          const local: string = specifier.local.name
          root
            .find(j.CallExpression)
            .filter((call: ASTPath<any>) => {
              const callee = call.node.callee
              return (
                (callee.type === 'Identifier' && callee.name === local) ||
                (callee.type === 'MemberExpression' &&
                  callee.object.type === 'Identifier' &&
                  callee.object.name === local &&
                  callee.property.name === 'raw')
              )
            })
            .forEach((call: ASTPath<any>) => {
              const [options] = call.node.arguments
              const status =
                options?.type === 'ObjectExpression' &&
                options.properties.find(
                  (property: any) =>
                    (property.key?.name ?? property.key?.value) === 'status',
                )
              if (!status) return
              context.flag(
                lineOf(status),
                'file-status-variant',
                'The fileStatus recipe has no status variant in v2: the root sets data-status. Remove status and style [data-status=…] instead.',
                PROPS_URL,
              )
            })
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

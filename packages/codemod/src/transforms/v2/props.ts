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
 *   `Collapsible.Root`
 * - `Carousel.Root` with `showIndicators` → `Carousel.El`
 * - `Slider.Thumbs` and `Slider.Marks` lose the props v2 reads from the root
 *   (`value`, `direction`)
 *
 * Flags: `<Text as>` with any other value, `<Table.Root caption>`,
 * `CircularProgress` `bgStyle`, `Accordion.ItemGroup` without `value`, Tag
 * palette, shape and usage combinations v2 doesn't have (or can't rule out),
 * a moved variant with no root in the same JSX (or a root that already sets
 * it), `Carousel.Root` with spread props that may hold `showIndicators`, and
 * `Slider.Thumbs` `usage`.
 *
 * `Carousel.Root showIndicators` → `Carousel.El` keeps what v1 rendered: v1
 * `Carousel.Root` was the same abstraction, so children that hold their own
 * indicators showed two sets in v1 too.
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
const DIALOG_URL = guide('dialog')
const PART_VARIANTS_URL = guide('variant-props-on-parts')
const CAROUSEL_URL = guide('carousel')
const SLIDER_URL = guide('slider')
/** Props v1 `Slider.Thumbs` and `Slider.Marks` took that v2 reads from the root. */
const SLIDER_DROPPED: Readonly<Record<string, readonly string[]>> = {
  'Slider.Thumbs': ['value', 'direction'],
  'Slider.Marks': ['direction'],
}
const TEXT_URL = guide('text-is-deprecated')
const CLOSABLE_PALETTES = new Set(['action', 'secondaryAction', 'danger'])
const HTML_ELEMENT = /^[a-z][a-z0-9]*$/
/** `styled-system/recipes` or one of its files, from any folder. */
const RECIPES = /(?:^|\/)styled-system\/recipes(?:\/[\w.-]+)?$/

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
      'table',
      'dialog',
      'variant-props-on-parts',
      'carousel',
      'slider',
    ],
    description:
      'shape="default" → "squared", Tabs.Tab/Panel → Trigger/Content, DialogProvider → Dialog.Root, <Text as> → cerberus.<el>, variants moved to the root, Carousel.El, flags changed props',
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
          `${key} moved from <${part}> to <${rootName}> in v2, and the ${rootName} already sets it: keep one.`,
          url,
        )
        return
      }
      const attributes: any[] = path.node.openingElement.attributes
      attributes.splice(attributes.indexOf(attribute), 1)
      parent.node.openingElement.attributes.push(attribute)
      context.edit(line, `<${part} ${key}>`, `<${nameOf(parent)} ${key}>`)
      changed = true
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

      if (name === 'Dialog') {
        moveToRoot(path, 'size', 'Dialog', 'Dialog.Root', DIALOG_URL)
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
        context.flag(
          line,
          'Admonition icon is deprecated in v2: pass an <Admonition.Indicator> child with the icon instead.',
          PROPS_URL,
        )
      }
      if (name === 'Collapsible.Content') {
        moveToRoot(
          path,
          'effect',
          'Collapsible.Content',
          'Collapsible.Root',
          PART_VARIANTS_URL,
        )
      }

      if (
        name === 'Carousel.Root' &&
        attribute('showIndicators') &&
        opening.name.type !== 'JSXMemberExpression'
      ) {
        // A flat v1 name (`CarouselRoot`) when v2/props runs without v2/imports
        context.flag(
          line,
          'CarouselRoot is the bare root in v1 and v2, so it never rendered indicators: remove showIndicators, or use <Carousel.El showIndicators> to show them.',
          CAROUSEL_URL,
        )
      } else if (
        name === 'Carousel.Root' &&
        !attribute('showIndicators') &&
        hasSpread
      ) {
        // v1 Carousel.Root read showIndicators from a spread too: v2 ignores it
        context.flag(
          line,
          'Carousel.Root ignores showIndicators in v2, and these spread props may set it. If they can, use <Carousel.El> (v1 Carousel.Root) here.',
          CAROUSEL_URL,
        )
      } else if (name === 'Carousel.Root' && attribute('showIndicators')) {
        // Keep the object as written: `Carousel.Root` or `C.Carousel.Root`
        const rename = (node: any) => {
          node.name.property = j.jsxIdentifier('El')
        }
        rename(opening)
        if (path.node.closingElement) rename(path.node.closingElement)
        context.edit(
          line,
          '<Carousel.Root showIndicators>',
          '<Carousel.El showIndicators>',
        )
        changed = true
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
        // A palette or usage that isn't a literal can't be checked: flag it
        // when it could be one v2 doesn't have
        if (palette === undefined && attribute('palette')) {
          if (closable) {
            context.flag(
              line,
              "Tag palette isn't a literal: closable tags (with onClick) take only action, secondaryAction or danger in v2.",
              PROPS_URL,
            )
          } else if (usage !== 'outlined') {
            context.flag(
              line,
              "Tag palette isn't a literal: filled tags have no secondaryAction palette in v2, so check it can't be.",
              PROPS_URL,
            )
          }
        }
        if (attribute('gradient') && usage !== 'outlined') {
          context.flag(
            line,
            typeof usage === 'string'
              ? 'Gradient tags take only usage="outlined" in v2.'
              : 'Gradient tags take only usage="outlined" in v2, and this usage isn\'t a literal: check it.',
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

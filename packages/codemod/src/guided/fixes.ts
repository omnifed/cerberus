/**
 * What the codemod can settle after the run without an agent. A transform
 * flags a spot when a rewrite could be wrong somewhere; here each flagged
 * spot is looked at on its own, so many have one right answer (`certain`),
 * some a good suggestion a person confirms (`likely`), and a few are a
 * choice between looks (`options`).
 *
 * Every fix takes the file with the TODO comment in it and returns the file
 * without it, or null when the code isn't a form it knows.
 */
import type { FoundTodo } from '../todo'
import { isCerberusSource } from '../transforms/cerberus-imports'
import { meaningful } from '../transforms/v2/part-children'
import { RENAME_TABLE } from '../transforms/v2/rename-table'
import type { SceneId, SceneValues } from './scenes'
import { withoutTodo } from './sites'
import {
  Source,
  addAttribute,
  attributeOf,
  changeImports,
  dropAttribute,
  hasSpread,
  literal,
  nameOf,
  splice,
  styledSystemPath,
  type Splice,
} from './source'

export interface Fix {
  /** `certain` is applied for you; `likely` is shown first. */
  confidence: 'certain' | 'likely'
  /** The whole file after the fix. */
  source: string
  /** What it did, in a few words: `Use the dark class`. */
  what: string
  /** Renders a little differently: look at it once. */
  check?: string
}

export interface ChoiceOption {
  id: string
  /** `Outlined gradient` */
  label: string
  /** What it looks like and what it costs, in a sentence. */
  detail: string
  recommended?: boolean
}

/** A rule whose fix is a choice, asked once for every spot. */
export interface RuleChoice {
  title: string
  /** What v1 did, what v2 does, and why it matters. */
  why: string
  scene: SceneId
  options: ChoiceOption[]
  /** What the scene shows for a spot: its text and its colors. */
  values(site: SiteSource): SceneValues
  apply(site: SiteSource, option: string): string | null
}

/** A flagged spot: the source without its comment, and its line in it. */
export interface SiteSource {
  source: Source
  line: number
  message: string
  rule: string
}

type Fixer = (site: SiteSource) =>
  | (Omit<Fix, 'source'> & {
      text: string
    })
  | null

const MODES = new Set(['light', 'dark', 'system'])
const ATTRIBUTE = 'data-color-mode'
/** One of the mode classes in a class list, and not Panda's `dark:bg_…`. */
const MODE_CLASS = String.raw`/(^|\s)(light|dark|system)(\s|$)/`

/** What a rule flags: a component by its v2 name, and what it looks for on it. */
interface Flagged {
  name: string
  when(element: any, message: string): boolean
}

const closable = (element: any, name: string) =>
  has(element, 'onClick') && has(element, name)

const has = (element: any, name: string) =>
  Boolean(attributeOf(element.openingElement, name))

const valueOf = (element: any, name: string) =>
  literal(attributeOf(element.openingElement, name)?.value)

const ignoresChildren = (name: string): Flagged => ({
  name,
  when: (element) =>
    meaningful(element.children).length > 0 || has(element, 'children'),
})

/**
 * What the transforms look for when they raise these rules (`v2/props.ts`,
 * `v2/part-children.ts`, `v2/v1-objects.ts`, `v2/rename-table.ts`). A TODO
 * names a line, so this finds its element among the others there.
 */
const FLAGGED: Record<string, Flagged> = {
  'file-upload-content-removed': {
    name: 'FileUpload.Content',
    when: () => true,
  },
  'tag-closable-shape': {
    name: 'Tag',
    when: (element) => closable(element, 'shape'),
  },
  'tag-closable-palette': {
    name: 'Tag',
    when(element, message) {
      if (!closable(element, 'palette')) return false
      const palette = valueOf(element, 'palette')
      // Both messages say which palette they're about
      const [, info, page] =
        / in v2, not (.+)\.$|rendered a closable (page) /.exec(message) ?? []
      const named = info ?? page
      return named
        ? palette === named
        : !['secondaryAction', 'danger', undefined].includes(palette)
    },
  },
  'tag-gradient-usage': {
    name: 'Tag',
    when: (element) =>
      has(element, 'gradient') && valueOf(element, 'usage') === 'filled',
  },
  'circular-progress-bg-style': {
    name: 'CircularProgress',
    when: (element) => has(element, 'bgStyle'),
  },
  'accordion-item-group-value': {
    name: 'Accordion.ItemGroup',
    when: (element) =>
      !has(element, 'value') && !hasSpread(element.openingElement),
  },
  'tooltip-positioning-placement': {
    name: 'Tooltip',
    when(element) {
      const positioning = attributeOf(element.openingElement, 'positioning')
      const properties = positioning?.value?.expression?.properties ?? []
      return (
        positioning &&
        !properties.some(
          (p: any) =>
            !p.computed && (p.key?.name ?? p.key?.value) === 'placement',
        )
      )
    },
  },
  'circular-progress-children': ignoresChildren('CircularProgress'),
  'progress-bar-children': ignoresChildren('ProgressBar'),
  'clipboard-copy-text-children': ignoresChildren('Clipboard.CopyText'),
  'clipboard-indicator-children': ignoresChildren('Clipboard.Indicator'),
  'dialog-close-icon-trigger-children': ignoresChildren(
    'Dialog.CloseIconTrigger',
  ),
  'field-status-indicator-children': ignoresChildren(
    'Field.StatusIndicatorWithIcon',
  ),
}

/**
 * The v2 name of a JSX element (`Tag`, `Dialog.CloseIconTrigger`), whatever
 * it's imported as, or null when it isn't Cerberus.
 */
function componentOf(source: Source, element: any): string | null {
  // A template, because the name of `<svg:g>` isn't a string
  let [first, ...rest] = `${nameOf(element.openingElement.name)}`.split('.')
  const imported = source
    .imports()
    .filter((node) => isCerberusSource(node.source.value))
    .flatMap((node) => node.specifiers)
    .find((s: any) => s.local.name === first)
  if (!imported) return null
  if (imported.type === 'ImportNamespaceSpecifier') [first, ...rest] = rest
  else first = imported.imported?.name
  const target = RENAME_TABLE.get(first)
  if (target?.kind === 'member') rest.unshift(target.member)
  if (target?.kind === 'member' || target?.kind === 'parts') {
    first = target.namespace
  }
  // v2 has no name for this one: v1's stays, with a TODO
  if (first === 'FileUploadContent') return 'FileUpload.Content'
  return [first, ...rest].join('.')
}

/**
 * The element a TODO is about: the one on its line that the rule flags. When
 * several are, they share the TODO, so there is none to pick.
 */
function elementAt({ source, line, message, rule }: SiteSource): any {
  const { name, when } = FLAGGED[rule]
  const found = source.nodes.filter(
    ({ node }) =>
      node.type === 'JSXElement' &&
      node.loc.start.line === line &&
      componentOf(source, node) === name &&
      when(node, message),
  )
  return found.length === 1 ? found[0].node : undefined
}

/** Whether an expression is always one of the color modes. */
function alwaysAMode(node: any): boolean {
  const text = literal(node)
  if (text !== undefined) return MODES.has(text)
  if (node.type === 'ConditionalExpression') {
    return alwaysAMode(node.consequent) && alwaysAMode(node.alternate)
  }
  // `props.mode || 'light'`: the fallback says what the rest is
  return (
    node.type === 'LogicalExpression' &&
    node.operator !== '&&' &&
    alwaysAMode(node.right)
  )
}

function setModeClass(
  site: SiteSource,
  element: string,
  value: any,
  statement: any,
): ReturnType<Fixer> {
  const { source } = site
  const q = (mode: string) => source.str(mode)
  const end = source.text[statement.end - 1] === ';' ? ';' : ''
  const lineStart = source.text.lastIndexOf('\n', statement.start - 1) + 1
  const indent = /^[ \t]*/.exec(source.text.slice(lineStart))![0]
  const text = `${element}.classList.remove(${[...MODES].map(q).join(', ')})${end}\n${indent}${element}.classList.add(${source.of(value)})${end}`
  return {
    confidence: alwaysAMode(value) ? 'certain' : 'likely',
    what: 'Set the color mode as a class',
    text: splice(source.text, [
      { start: statement.start, end: statement.end, text },
    ]),
  }
}

const inBlock = (parents: any[]) =>
  ['BlockStatement', 'Program', 'SwitchCase'].includes(parents.at(-1)?.type)

const colorModeDataset: Fixer = (site) => {
  const { source } = site
  const found = source.at(
    site.line,
    ({ node, parents }) =>
      node.type === 'ExpressionStatement' && inBlock(parents),
  )
  const expression = found?.node.expression
  const target =
    expression?.type === 'AssignmentExpression' && expression.operator === '='
      ? expression.left
      : expression?.type === 'UnaryExpression' &&
          expression.operator === 'delete'
        ? expression.argument
        : null
  if (
    target?.type !== 'MemberExpression' ||
    (target.property.name ?? target.property.value) !== 'colorMode' ||
    target.object.type !== 'MemberExpression' ||
    target.object.property.name !== 'dataset'
  ) {
    return null
  }
  const element = source.of(target.object.object)
  if (expression.type === 'AssignmentExpression') {
    return setModeClass(site, element, expression.right, found!.node)
  }
  const modes = [...MODES].map((mode) => source.str(mode)).join(', ')
  return {
    confidence: 'certain',
    what: 'Remove the color mode class',
    text: splice(source.text, [
      {
        start: expression.start,
        end: expression.end,
        text: `${element}.classList.remove(${modes})`,
      },
    ]),
  }
}

/** `[data-color-mode="dark"]` → `.dark` inside a string or a template. */
const modeSelectors = (raw: string) =>
  raw
    .replace(
      /\[data-color-mode=(\\?["']?)(light|dark|system|\$\{[^}]+\})\1\]/g,
      '.$2',
    )
    .replaceAll('[data-color-mode]', ':is(.light, .dark, .system)')

const colorModeString: Fixer = (site) => {
  const { source } = site
  const found = source.at(
    site.line,
    ({ node }) =>
      literal(node)?.includes(ATTRIBUTE) === true ||
      (node.type === 'TemplateLiteral' && source.of(node).includes(ATTRIBUTE)),
  )
  if (!found) return null
  const { node, parents } = found
  const call = parents.at(-1)
  const method = call?.callee?.property?.name
  if (
    literal(node) === ATTRIBUTE &&
    call?.type === 'CallExpression' &&
    call.arguments[0] === node
  ) {
    const value = call.arguments[1]
    const args = {
      start: source.text.indexOf('(', call.callee.end) + 1,
      end: call.end - 1,
    }
    if (method === 'toHaveAttribute') {
      const mode = literal(value)
      if (value) {
        if (!mode || !MODES.has(mode)) return null
        return {
          confidence: 'certain',
          what: `Test for the ${mode} class`,
          text: splice(source.text, [
            {
              start: call.callee.property.start,
              end: call.callee.property.end,
              text: 'toHaveClass',
            },
            { ...args, text: source.of(value) },
          ]),
        }
      }
      // expect(element)[.not].toHaveAttribute('data-color-mode')
      const inner = call.callee.object
      const expected =
        inner.type === 'MemberExpression' && inner.property.name === 'not'
          ? inner.object
          : inner
      const element = expected.arguments?.[0]
      if (
        expected.type !== 'CallExpression' ||
        expected.callee.name !== 'expect' ||
        !['Identifier', 'MemberExpression', 'CallExpression'].includes(
          element?.type,
        )
      ) {
        return null
      }
      return {
        confidence: 'certain',
        what: 'Test for the color mode classes',
        text: splice(source.text, [
          { start: element.end, end: element.end, text: '.className' },
          {
            start: call.callee.property.start,
            end: call.callee.property.end,
            text: 'toMatch',
          },
          { ...args, text: MODE_CLASS },
        ]),
      }
    }
    const statement = parents.at(-2)
    if (
      method === 'setAttribute' &&
      value &&
      statement?.type === 'ExpressionStatement' &&
      inBlock(parents.slice(0, -2))
    ) {
      return setModeClass(site, source.of(call.callee.object), value, statement)
    }
    return null
  }
  const before = source.of(node)
  const after = modeSelectors(before)
  if (after === before || after.includes(ATTRIBUTE)) return null
  return {
    confidence: 'certain',
    what: 'Select the color mode by its class',
    text: splice(source.text, [
      { start: node.start, end: node.end, text: after },
    ]),
  }
}

/**
 * The three Panda type rules are one job: the values a style prop takes. All
 * uses in the file change together, so the second and third TODO of a file
 * only lose their comment.
 */
const pandaTypes: Fixer = (site) => {
  const { source } = site
  const edits: Splice[] = []
  const add = new Set<string>()
  const lower = (name: string) => name[0].toLowerCase() + name.slice(1)
  const isStyleValue = (node: any, name: string) =>
    node.type === 'TSIndexedAccessType' &&
    node.objectType.typeName?.name === name &&
    node.indexType.type === 'TSLiteralType'
  /** `'colors'` is a token category: the style prop that takes it is `color`. */
  const propKey = (index: any) =>
    source.of(index).replace(/^(['"])colors\1$/, '$1color$1')
  /** v2's form of one type, or null when it isn't one that moved. */
  const converted = (node: any): string | null => {
    const value = (name: string, key: string) => {
      add.add(name)
      return `${name}[${key}]`
    }
    if (isStyleValue(node, 'UtilityValues')) {
      return value('SystemProperties', propKey(node.indexType))
    }
    if (isStyleValue(node, 'CssProperties')) {
      return value('PropertyValueMap', source.of(node.indexType))
    }
    if (
      node.type === 'TSTypeReference' &&
      node.typeName.type === 'TSQualifiedName' &&
      node.typeName.left.name === 'Property' &&
      source
        .imports()
        .some((i) => /types\/csstype(?:\.\w+)?$/.test(i.source.value))
    ) {
      return value(
        'PropertyValueMap',
        source.str(lower(node.typeName.right.name)),
      )
    }
    return null
  }
  // Rewritten whole, members included: nothing inside gets an edit of its own
  const unions = new Set<any>()
  for (const { node, parents } of source.nodes) {
    if (node.type !== 'TSUnionType') continue
    // UtilityValues['color'] | CssVars | CssProperties['color'] | AnyString
    // is what SystemProperties['color'] holds
    const utility = node.types.find((t: any) =>
      isStyleValue(t, 'UtilityValues'),
    )
    if (!utility || parents.some((p) => unions.has(p))) continue
    unions.add(node)
    const key = propKey(utility.indexType)
    const covered = (t: any) =>
      ['CssVars', 'AnyString'].includes(t.typeName?.name) ||
      ((isStyleValue(t, 'UtilityValues') || isStyleValue(t, 'CssProperties')) &&
        propKey(t.indexType) === key)
    const rest = node.types.filter((t: any) => !covered(t))
    // SystemProperties[…] is responsive already: ConditionalValue goes too
    const around = parents.at(-2)
    const whole =
      !rest.length && around?.typeName?.name === 'ConditionalValue'
        ? around
        : node
    edits.push({
      start: whole.start,
      end: whole.end,
      text: [
        `SystemProperties[${key}]`,
        ...rest.map((t: any) => converted(t) ?? source.of(t)),
      ].join(' | '),
    })
    add.add('SystemProperties')
  }
  for (const { node, parents } of source.nodes) {
    if (unions.has(node) || parents.some((p) => unions.has(p))) continue
    const text = converted(node)
    if (text) edits.push({ start: node.start, end: node.end, text })
  }
  const replaced = splice(source.text, edits)
  const types = styledSystemPath(source, 'types')
  const old = source.imports().flatMap((node) =>
    /styled-system\/types/.test(node.source.value)
      ? node.specifiers
          .filter((s: any) =>
            [
              'CssProperties',
              'UtilityValues',
              'Property',
              'CssVars',
              'AnyString',
              'ConditionalValue',
            ].includes(s.imported?.name),
          )
          .map((s: any) => ({
            from: node.source.value as string,
            name: s.imported.name as string,
          }))
      : [],
  )
  const text = changeImports(replaced, source.file, {
    remove: old,
    add: [...add].map((name) => ({ from: types, name, type: true })),
  })
  // A use this doesn't know (a bare `CssProperties`) is still imported
  const left = new Source(text, source.file)
    .imports()
    .some(
      (node) =>
        /types\/(?:csstype|prop-type)/.test(node.source.value) ||
        (/styled-system\/types/.test(node.source.value) &&
          node.specifiers.some(
            (s: any) => s.imported?.name === 'CssProperties',
          )),
    )
  return left
    ? null
    : {
        confidence: 'certain',
        what: "Use Panda v2's value types",
        text,
      }
}

const fileUploadContent: Fixer = (site) => {
  const { source } = site
  const element = elementAt(site)
  if (!element) return null
  const opening = element.openingElement
  if (hasSpread(opening)) return null
  const className = attributeOf(opening, 'className')
  const slot = 'fileUploader().label'
  const edits: Splice[] = [
    { start: opening.name.start, end: opening.name.end, text: 'div' },
  ]
  if (element.closingElement) {
    const { name } = element.closingElement
    edits.push({ start: name.start, end: name.end, text: 'div' })
  }
  if (className) {
    const value =
      className.value.type === 'JSXExpressionContainer'
        ? source.of(className.value.expression)
        : source.str(className.value.value)
    edits.push({
      start: className.value.start,
      end: className.value.end,
      text: `{cx(${slot}, ${value})}`,
    })
  } else {
    edits.push({
      start: opening.name.end,
      end: opening.name.end,
      text: ` className={${slot}}`,
    })
  }
  const bound = source
    .imports()
    .some((node) =>
      node.specifiers.some(
        (s: any) =>
          s.local.name === 'fileUploader' &&
          /styled-system\/recipes/.test(node.source.value),
      ),
    )
  if (!bound && source.uses('fileUploader')) return null
  return {
    confidence: 'certain',
    what: 'Use a div with the recipe’s label class',
    text: changeImports(splice(source.text, edits), source.file, {
      remove: source.imports().flatMap((node) =>
        node.specifiers
          .filter((s: any) => s.imported?.name === 'FileUploadContent')
          .map((s: any) => ({
            from: node.source.value,
            name: s.imported.name,
          })),
      ),
      add: [
        { from: styledSystemPath(source, 'recipes'), name: 'fileUploader' },
        ...(className
          ? [{ from: styledSystemPath(source, 'css'), name: 'cx' }]
          : []),
      ],
    }),
  }
}

const fileStatusVariant: Fixer = (site) => {
  const { source } = site
  const found = source.at(
    site.line,
    ({ node }) =>
      node.type === 'CallExpression' &&
      /^fileStatus(?:\.raw)?$/.test(source.of(node.callee)),
  )
  const options = found?.node.arguments[0]
  if (options?.type !== 'ObjectExpression') return null
  const isStatus = (p: any) => (p.key?.name ?? p.key?.value) === 'status'
  const status = options.properties.find(isStatus)
  if (!status) return null
  const rest = options.properties.filter((p: any) => !isStatus(p))
  const edits: Splice[] = [
    {
      start: options.start,
      end: options.end,
      text: rest.length
        ? `{ ${rest.map((p: any) => source.of(p)).join(', ')} }`
        : '',
    },
  ]
  // The root sets data-status in v2: the element with the root slot's class
  const local = found!.parents.findLast((p) => p.type === 'VariableDeclarator')
    ?.id?.name
  const roots = local
    ? source.nodes.filter(({ node }) => {
        if (node.type !== 'JSXOpeningElement') return false
        const className = attributeOf(node, 'className')
        return (
          className &&
          new RegExp(`\\b${local}\\.root\\b`).test(source.of(className))
        )
      })
    : []
  if (roots.length === 1 && !attributeOf(roots[0].node, 'data-status')) {
    edits.push(
      addAttribute(
        source,
        roots[0].node,
        `data-status={${source.of(status.value)}}`,
      ),
    )
  }
  return {
    confidence: roots.length === 1 ? 'certain' : 'likely',
    what:
      roots.length === 1
        ? 'Move the status to data-status on the root'
        : 'Drop the status variant',
    text: splice(source.text, edits),
  }
}

/** A gradient tag with its leftover `usage="filled"` dropped or replaced. */
function gradientUsage(site: SiteSource, outlined: boolean): string | null {
  const opening = elementAt(site)?.openingElement
  const usage = opening && attributeOf(opening, 'usage')
  if (!usage) return null
  return splice(site.source.text, [
    outlined
      ? { start: usage.start, end: usage.end, text: 'usage="outlined"' }
      : dropAttribute(site.source, usage),
  ])
}

const closableShape: Fixer = (site) => {
  const opening = elementAt(site)?.openingElement
  const shape = opening && attributeOf(opening, 'shape')
  return shape
    ? {
        confidence: 'certain',
        what: 'Drop shape: closable tags have one shape',
        check: 'Closable tags have a new shape and size in v2.',
        text: splice(site.source.text, [dropAttribute(site.source, shape)]),
      }
    : null
}

function closablePalette(site: SiteSource, palette: string): string | null {
  const opening = elementAt(site)?.openingElement
  const attribute = opening && attributeOf(opening, 'palette')
  return attribute
    ? splice(site.source.text, [
        {
          start: attribute.start,
          end: attribute.end,
          text: `palette="${palette}"`,
        },
      ])
    : null
}

/** v1 drew a closable `page` tag as `secondaryAction`. */
const closablePage: Fixer = (site) => {
  const opening = elementAt(site)?.openingElement
  const palette = opening && attributeOf(opening, 'palette')
  if (!palette || literal(palette.value) !== 'page') return null
  const text = closablePalette(site, 'secondaryAction')
  return text
    ? { confidence: 'certain', what: 'Keep v1’s secondaryAction look', text }
    : null
}

const bgStyle: Fixer = (site) => {
  const opening = elementAt(site)?.openingElement
  const attribute = opening && attributeOf(opening, 'bgStyle')
  if (!attribute || attributeOf(opening, 'usage')) return null
  return {
    confidence: 'certain',
    what: 'Rename bgStyle to usage',
    text: splice(site.source.text, [
      { start: attribute.name.start, end: attribute.name.end, text: 'usage' },
    ]),
  }
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const accordionValue: Fixer = (site) => {
  const opening = elementAt(site)?.openingElement
  if (!opening || attributeOf(opening, 'value')) return null
  const key = attributeOf(opening, 'key')
  const heading = literal(attributeOf(opening, 'heading')?.value)
  const value = key
    ? key.value.type === 'JSXExpressionContainer'
      ? `value={String(${site.source.of(key.value.expression)})}`
      : `value=${site.source.of(key.value)}`
    : heading && slug(heading)
      ? `value="${slug(heading)}"`
      : null
  return value
    ? {
        confidence: 'likely',
        what: 'Give the item a value',
        text: splice(site.source.text, [
          addAttribute(site.source, opening, value),
        ]),
      }
    : null
}

/** v1 opened a tooltip at the bottom when its positioning named no side. */
const tooltipPlacement: Fixer = (site) => {
  const opening = elementAt(site)?.openingElement
  const attribute = opening && attributeOf(opening, 'positioning')
  const expression = attribute?.value?.expression
  if (!expression) return null
  const { source } = site
  const inner =
    expression.type === 'ObjectExpression'
      ? expression.properties.map((p: any) => source.of(p)).join(', ')
      : `...${/^(?:Identifier|MemberExpression|CallExpression|OptionalMemberExpression)$/.test(expression.type) ? source.of(expression) : `(${source.of(expression)})`}`
  return {
    confidence: 'certain',
    what: 'Keep v1’s bottom placement as the default',
    text: splice(source.text, [
      {
        start: expression.start,
        end: expression.end,
        text: `{ placement: ${source.str('bottom')}, ${inner} }`,
      },
    ]),
  }
}

/** `CerberusPrimitiveProps<P>` was `P`, children and the style props. */
const factoryType: Fixer = (site) => {
  const { source } = site
  const NAME = 'CerberusPrimitiveProps'
  const declaration = source
    .imports()
    .find((node) => node.specifiers.some((s: any) => s.imported?.name === NAME))
  if (!declaration || !site.message.startsWith(`${NAME}:`)) return null
  const uses = source.nodes.filter(
    ({ node }) =>
      (node.type === 'TSTypeReference' && node.typeName.name === NAME) ||
      (node.type === 'TSExpressionWithTypeArguments' &&
        node.expression.name === NAME),
  )
  if (!uses.length || uses.some(({ node }) => !node.typeParameters)) return null
  const add = new Map<string, string>([['PropsWithChildren', 'react']])
  const edits = uses.map(({ node, parents }): Splice => {
    const parameter = source.of(node.typeParameters.params[0])
    const wrapped = parents.some(
      (p) =>
        p.type === 'TSTypeReference' && p.typeName.name === 'PropsWithChildren',
    )
    add.set('JsxStyleProps', styledSystemPath(source, 'types'))
    const props = `${parameter} & JsxStyleProps`
    return {
      start: node.start,
      end: node.end,
      text: wrapped ? props : `PropsWithChildren<${props}>`,
    }
  })
  return {
    confidence: 'likely',
    what: 'Spell out what the type held: children and style props',
    text: changeImports(splice(source.text, edits), source.file, {
      remove: [{ from: declaration.source.value, name: NAME }],
      add: [...add].map(([name, from]) => ({ name, from, type: true })),
    }),
  }
}

/** Children v1 dropped: without them, v2 renders what v1 did. */
const ignoredChildren: Fixer = (site) => {
  const element = elementAt(site)
  if (!element?.closingElement || hasSpread(element.openingElement)) return null
  const { source } = site
  const { openingElement: opening } = element
  let end = opening.end - 1
  while (/\s/.test(source.text[end - 1])) end--
  return {
    confidence: 'likely',
    what: 'Drop the children, which v1 never showed',
    text: splice(source.text, [{ start: end, end: element.end, text: ' />' }]),
  }
}

const FIXERS: Record<string, Fixer[]> = {
  'color-mode-dataset': [colorModeDataset],
  'color-mode-string': [colorModeString],
  'css-properties-type-removed': [pandaTypes],
  'csstype-import-removed': [pandaTypes],
  'prop-type-import-removed': [pandaTypes],
  'file-upload-content-removed': [fileUploadContent],
  'file-status-variant': [fileStatusVariant],
  'tag-closable-shape': [closableShape],
  'tag-closable-palette': [closablePage],
  'circular-progress-bg-style': [bgStyle],
  'accordion-item-group-value': [accordionValue],
  'tooltip-positioning-placement': [tooltipPlacement],
  'factory-type-removed': [factoryType],
  'circular-progress-children': [ignoredChildren],
  'progress-bar-children': [ignoredChildren],
  'clipboard-copy-text-children': [ignoredChildren],
  'clipboard-indicator-children': [ignoredChildren],
  'dialog-close-icon-trigger-children': [ignoredChildren],
  'field-status-indicator-children': [ignoredChildren],
}

/** The rules the codemod asks about itself, with the answers it can apply. */
export const RULE_CHOICES: Record<string, RuleChoice> = {
  'tag-gradient-usage': {
    title: 'Filled gradient tags',
    why: 'v2 fills a gradient tag too, unless it says usage="outlined".',
    scene: 'tag-gradient',
    options: [
      {
        id: 'filled',
        label: 'Filled gradient',
        detail: 'Looks the same as v1. Drops usage="filled", now the default.',
        recommended: true,
      },
      {
        id: 'outlined',
        label: 'Outlined gradient',
        detail: 'Quieter: the gradient becomes the border, on the page color.',
      },
    ],
    values: tagValues,
    apply: (site, option) => gradientUsage(site, option === 'outlined'),
  },
  'tag-closable-palette': {
    title: 'Closable tags in a color v2 doesn’t have',
    why: 'v1 drew a tag with a close button in any palette. In v2 it is secondaryAction, page or danger.',
    scene: 'tag-closable',
    options: [
      {
        id: 'secondaryAction',
        label: 'secondaryAction',
        detail: 'The default closable tag, and the closest to a colored one.',
        recommended: true,
      },
      { id: 'page', label: 'page', detail: 'Quieter: a neutral tag.' },
      {
        id: 'danger',
        label: 'danger',
        detail: 'Red. For a warning, it keeps the “pay attention” look.',
      },
    ],
    values: tagValues,
    apply: closablePalette,
  },
}

/** A tag's own text, gradient and palette, where the code spells them out. */
function tagValues(site: SiteSource): SceneValues {
  const element = elementAt(site)
  if (!element) return {}
  const texts: string[] = []
  const collect = (node: any) => {
    for (const child of node.children ?? []) {
      if (child.type === 'JSXText') texts.push(child.value)
      else if (child.type === 'JSXElement') collect(child)
      else if (child.type === 'JSXExpressionContainer') {
        const text = literal(child.expression)
        if (text) texts.push(text)
      }
    }
  }
  collect(element)
  // Not a stray `+` from an expression: something that reads as a label
  const text = texts.join(' ').replace(/\s+/g, ' ').trim()
  const value = (name: string) =>
    literal(attributeOf(element.openingElement, name)?.value)
  return Object.fromEntries(
    Object.entries({
      text: /\p{L}{2}/u.test(text) ? text : undefined,
      gradient: value('gradient'),
      palette: value('palette'),
    }).filter((entry): entry is [string, string] => Boolean(entry[1])),
  )
}

/** What a rule's scene shows for a TODO. */
export function valuesFor(
  source: string,
  file: string,
  todo: FoundTodo,
): SceneValues {
  const choice = todo.rule ? RULE_CHOICES[todo.rule] : undefined
  const site = choice && siteSource(source, file, todo)
  return site ? choice.values(site) : {}
}

function siteSource(
  source: string,
  file: string,
  todo: FoundTodo,
): SiteSource | null {
  if (!/\.[cm]?[jt]sx?$/.test(file)) return null
  try {
    const bare = withoutTodo(source, todo)
    return {
      source: new Source(bare, file),
      line: todo.line - 1,
      message: todo.message,
      rule: todo.rule as string,
    }
  } catch {
    // The file doesn't parse as it is now (an edit in progress)
    return null
  }
}

/** The fix for a TODO, or null when a person or an agent has to look. */
export function fixFor(
  source: string,
  file: string,
  todo: FoundTodo,
): Fix | null {
  const site = todo.rule ? siteSource(source, file, todo) : null
  if (!site) return null
  for (const fixer of FIXERS[todo.rule as string] ?? []) {
    try {
      const fix = fixer(site)
      if (fix && parses(fix.text, file)) {
        const { text, ...rest } = fix
        return { ...rest, source: text }
      }
    } catch {
      // Code a fixer doesn't expect costs its suggestion, not the run
    }
  }
  return null
}

/** Apply a choice's option to one TODO, or null when it can't. */
export function applyOption(
  source: string,
  file: string,
  todo: FoundTodo,
  option: string,
): string | null {
  const choice = todo.rule ? RULE_CHOICES[todo.rule] : undefined
  const site = choice && siteSource(source, file, todo)
  if (!site) return null
  const text = choice.apply(site, option)
  return text !== null && parses(text, file) ? text : null
}

function parses(text: string, file: string): boolean {
  try {
    new Source(text, file)
    return true
  } catch {
    return false
  }
}

/**
 * Guide §6, searched by the codemod: names that exist in v1 and v2 and act
 * differently, so nothing fails to compile. Where v1's output can be kept
 * with a small edit, it is, and the spot is listed. The rest is a list of
 * places to look at.
 */
import { importsCerberus } from '../preflight'
import {
  Source,
  addAttribute,
  attributeOf,
  literal,
  nameOf,
  splice,
  type Splice,
} from './source'

export interface Look {
  file: string
  line: number
  /** Groups spots on the Done screen: `Closable tags`. */
  title: string
  /** What should look different, in a sentence. */
  text: string
}

export interface BehaviorResult {
  source: string
  /** What was kept as v1 had it. */
  kept: Array<{ line: number; what: string }>
  looks: Omit<Look, 'file'>[]
}

/** `Field.Label`, however the file imported its namespace. */
const parentElement = (parents: any[], names: RegExp) =>
  parents.findLast(
    (p) => p.type === 'JSXElement' && names.test(nameOf(p.openingElement.name)),
  )

const isOn = (attribute: any) =>
  Boolean(attribute) &&
  !(
    attribute.value?.type === 'JSXExpressionContainer' &&
    attribute.value.expression.type === 'BooleanLiteral' &&
    !attribute.value.expression.value
  )

const TEST_FILE = /(?:\.(?:test|spec)\.|__tests__\/)/

/** Search one file. `null` when there is nothing for §6 in it. */
export function searchBehavior(
  text: string,
  file: string,
): BehaviorResult | null {
  if (!/\.[cm]?[jt]sx$/.test(file)) return null
  if (!importsCerberus(text) || TEST_FILE.test(file)) return null
  let source: Source
  try {
    source = new Source(text, file)
  } catch {
    return null
  }
  const edits: Splice[] = []
  const kept: BehaviorResult['kept'] = []
  const looks: BehaviorResult['looks'] = []
  const locals = new Set(
    source
      .imports()
      .filter((node) => importsCerberus(source.of(node)))
      .flatMap((node) => node.specifiers.map((s: any) => s.local.name)),
  )

  for (const { node, parents } of source.nodes) {
    if (node.type !== 'JSXElement') continue
    const opening = node.openingElement
    const name = nameOf(opening.name)
    if (!locals.has(name.split('.')[0])) continue
    const line: number = node.loc.start.line
    const has = (attribute: string) => attributeOf(opening, attribute)
    const contains = (test: RegExp) =>
      node.children.some(
        (c: any) =>
          c.type === 'JSXElement' && test.test(nameOf(c.openingElement.name)),
      )

    // v1's label part said "(required)" itself; v2's says nothing, and its
    // indicator says `*`. Directly inside <Field>, which adds it, both are fine
    const inField =
      parents.at(-1)?.type === 'JSXElement' &&
      nameOf(parents.at(-1).openingElement.name) === 'Field'
    if (name === 'Field.Label' && node.closingElement && !inField) {
      const field = parentElement(parents, /^Field(?:\.Root)?$/)
      if (
        field &&
        isOn(attributeOf(field.openingElement, 'required')) &&
        !contains(/^Field\.RequiredIndicator$/)
      ) {
        const at = node.closingElement.start
        edits.push({
          start: at,
          end: at,
          text: '<Field.RequiredIndicator>(required)</Field.RequiredIndicator>',
        })
        kept.push({ line, what: 'Kept “(required)” in the label' })
      }
    }
    if (
      name === 'Field.RequiredIndicator' &&
      !node.closingElement &&
      !inField &&
      !has('children')
    ) {
      const props = source.text.slice(opening.start + 1, opening.end - 2)
      edits.push({
        start: node.start,
        end: node.end,
        text: `<${props.trimEnd()}>(required)</Field.RequiredIndicator>`,
      })
      kept.push({ line, what: 'Kept “(required)” in the label' })
    }

    // v1 rendered nothing for an empty message; v2 renders an empty element
    if (name === 'Field.ErrorText' && node.children.length === 1) {
      const child = node.children[0]
      const parent = parents.at(-1)
      if (
        child.type === 'JSXExpressionContainer' &&
        /^(?:Identifier|MemberExpression|OptionalMemberExpression)$/.test(
          child.expression.type,
        ) &&
        ['JSXElement', 'JSXFragment'].includes(parent?.type)
      ) {
        const value = source.of(child.expression)
        edits.push(
          { start: node.start, end: node.start, text: `{${value} && (` },
          { start: node.end, end: node.end, text: ')}' },
        )
        kept.push({ line, what: 'Kept the error text out until there is one' })
      }
    }

    // v1 drew the chevron at 24px in every size; v2 draws 16px in sm
    if (name === 'Accordion.ItemGroup' && node.closingElement) {
      const root = parentElement(parents, /^Accordion(?:\.Root)?$/)
      const size = root && attributeOf(root.openingElement, 'size')
      if (
        size &&
        literal(size.value) === 'sm' &&
        !contains(/^Accordion\.ItemIndicator$/)
      ) {
        edits.push({
          start: opening.end,
          end: opening.end,
          text: '<Accordion.ItemIndicator h="6" w="6" />',
        })
        kept.push({ line, what: 'Kept the 24px chevron' })
      }
    }

    // A v1 sort button submitted the form around it
    if (
      name === 'Table.Trigger' &&
      !has('type') &&
      parentElement(parents, /^form$/)
    ) {
      edits.push(addAttribute(source, opening, 'type="submit"'))
      kept.push({ line, what: 'Kept the table trigger submitting its form' })
    }

    if (name === 'Tag' && has('onClick')) {
      looks.push({
        line,
        title: 'Closable tags',
        text: 'Taller (2rem), with a thin border and a ghost close button.',
      })
    } else if (
      /^(?:Button|IconButton|Tabs(?:\.Root)?)$/.test(name) &&
      literal(has('palette')?.value) === 'secondaryAction'
    ) {
      looks.push({
        line,
        title: 'secondaryAction colors',
        text: 'Now drawn in its own colors. v1 never generated them.',
      })
    }
    if (name === 'Menu.Indicator') {
      looks.push({
        line,
        title: 'Menu indicators',
        text: 'Centered inline. v1 had no styles for it.',
      })
    }
  }
  if (!edits.length && !looks.length) return null
  return { source: splice(text, edits), kept, looks }
}

/**
 * jscodeshift plumbing shared by the JS/TS transforms: parsing, printing with
 * the file's own quote style, and finding the references to a binding.
 */
import jscodeshift, {
  type ASTPath,
  type Collection,
  type JSCodeshift,
} from 'jscodeshift'
import type { Transform, TransformContext } from '../types'

export const JS_FILE = /\.(?:[cm]?[jt]sx?)$/
const DECLARATION_FILE = /\.d\.[cm]?ts$/

/** `.ts` files can hold `<T>x` casts, which the `tsx` parser rejects. */
export function parserFor(file: string): 'ts' | 'tsx' {
  return /\.[cm]?ts$/.test(file) ? 'ts' : 'tsx'
}

/** The quote style of the file's first import or export source. */
export function quoteStyle(source: string): 'single' | 'double' {
  const match = /^\s*(?:import|export)\b[^'"\n]*(['"])/m.exec(source)
  return match?.[1] === '"' ? 'double' : 'single'
}

/** Whether multi-line lists in the file end with a comma. */
export function usesTrailingCommas(source: string): boolean {
  return /,[ \t]*\r?\n[ \t]*[\]})]/.test(source)
}

/** Nodes that end in a `;` in semicolon style. */
const TERMINATED = new Set([
  'ExpressionStatement',
  'VariableDeclaration',
  'ImportDeclaration',
  'ExportNamedDeclaration',
  'ExportAllDeclaration',
  'ExportDefaultDeclaration',
  'ReturnStatement',
  'ThrowStatement',
  'BreakStatement',
  'ContinueStatement',
  'DebuggerStatement',
  'TSTypeAliasDeclaration',
  'TSExportAssignment',
  'ClassProperty',
  'ClassPrivateProperty',
])

/** The `;` offsets of terminated nodes, and how many such nodes there are. */
function terminators(j: JSCodeshift, code: string) {
  const ends = new Set<number>()
  let total = 0
  j(code)
    .find(j.Node)
    .forEach((path: ASTPath<any>) => {
      const node = path.node
      if (!TERMINATED.has(node.type) || typeof node.end !== 'number') return
      // `for (let i = 0; …)` and `export const x = 1` count once
      const parent = path.parent?.node
      if (
        node.type === 'VariableDeclaration' &&
        (/^For/.test(parent?.type) || parent?.type === 'ExportNamedDeclaration')
      ) {
        return
      }
      total++
      if (code[node.end - 1] === ';') ends.add(node.end - 1)
    })
  return { ends, total }
}

/**
 * recast prints `;` after every statement it reprints. In a file written
 * without semicolons, drop the ones it added, unless the next line starts
 * with a character that would join the two statements.
 */
export function matchSemicolons(
  j: JSCodeshift,
  source: string,
  output: string,
) {
  const before = terminators(j, source)
  if (before.ends.size > 0 || before.total === 0) return output
  const { ends } = terminators(j, output)
  let result = ''
  let last = 0
  for (const end of [...ends].sort((a, b) => a - b)) {
    const next = /^(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*(.)?/.exec(
      output.slice(end + 1),
    )?.[1]
    if (next && '([`+-/'.includes(next)) continue
    result += output.slice(last, end)
    last = end + 1
  }
  return result + output.slice(last)
}

/**
 * When recast reprints the program (a statement was added to it), it prints
 * each directive's own text and then `;\n`: `'use client';` becomes
 * `'use client';;`, and the blank line after it is lost. Put the file's own
 * text back, up to the first statement.
 */
export function matchDirectives(
  source: string,
  directives: Array<{ start: number; end: number }>,
  output: string,
) {
  if (!directives.length) return output
  const first = directives[0]
  const last = directives[directives.length - 1]
  const reprinted = directives
    .map((d) => `${source.slice(d.start, d.end)};\n`)
    .join('')
  const at = output.indexOf(reprinted)
  if (at === -1 || output.slice(0, at) !== source.slice(0, first.start)) {
    return output
  }
  const gap = /^\s*/.exec(source.slice(last.end))?.[0] ?? ''
  return source.slice(0, last.end) + gap + output.slice(at + reprinted.length)
}

/**
 * A string literal printed with the given quote. recast prints a Babel
 * `StringLiteral` from its value with the file's quote option, but keeps the
 * raw text of a `Literal`.
 */
export function quotedString(j: JSCodeshift, value: string, quote: string) {
  const body = value.replaceAll('\\', '\\\\').replaceAll(quote, `\\${quote}`)
  const node: any = j.literal(value)
  node.extra = { raw: `${quote}${body}${quote}`, rawValue: value }
  return node
}

/**
 * A JSX attribute the codemod moves, with a string in braces written plainly:
 * `size={'md'}` and ``size={`md`}`` → `size="md"`. A JSX attribute string
 * has no escapes and decodes `&…;` entities, so a value with a backslash, a
 * line break, an `&` or both quotes keeps its braces.
 */
export function plainAttribute(j: JSCodeshift, attribute: any) {
  const value = attribute.value
  if (value?.type !== 'JSXExpressionContainer') return attribute
  const node = value.expression
  const text =
    (node.type === 'StringLiteral' || node.type === 'Literal') &&
    typeof node.value === 'string'
      ? node.value
      : node.type === 'TemplateLiteral' && node.expressions.length === 0
        ? (node.quasis[0].value.cooked as string)
        : undefined
  if (text === undefined || /[\\\n\r&]/.test(text)) return attribute
  const quote = !text.includes('"') ? '"' : !text.includes("'") ? "'" : null
  if (!quote) return attribute
  const literal: any = j.literal(text)
  literal.extra = { raw: `${quote}${text}${quote}`, rawValue: text }
  attribute.value = literal
  return attribute
}

/** The 1-based line a node started on in the original source (0 if new). */
export function lineOf(node: { loc?: { start: { line: number } } | null }) {
  return node.loc?.start.line ?? 0
}

/** A string literal, from either parser. */
export const isString = (node: any) =>
  node?.type === 'StringLiteral' ||
  (node?.type === 'Literal' && typeof node.value === 'string')

/** An expression without the TS and parenthesis wrappers around it. */
export const unwrap = (node: any): any =>
  node &&
  (node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'ParenthesizedExpression')
    ? unwrap(node.expression)
    : node

/** The text of a string, or of a template with no expressions. */
export const staticText = (node: any): string | undefined =>
  isString(node)
    ? node.value
    : node?.type === 'TemplateLiteral' && node.expressions.length === 0
      ? node.quasis[0].value.cooked
      : undefined

export const isMember = (node: any) =>
  node?.type === 'MemberExpression' || node?.type === 'OptionalMemberExpression'

/** The name a member expression reads: `a.b`, `a['b']`, `a?.b`. */
export const memberName = (node: any): string | undefined =>
  node.computed ? staticText(node.property) : node.property.name

/** The key of an object property or pattern property, when it's static. */
export const propertyKey = (property: any): string | undefined =>
  property.computed
    ? staticText(property.key)
    : (property.key?.name ?? staticText(property.key))

export interface JsTransformApi {
  j: JSCodeshift
  root: Collection
  context: TransformContext
}

/**
 * A transform over JS/TS files. `run` mutates the tree and returns whether it
 * changed anything; the file is reprinted only then, so untouched files keep
 * their bytes.
 */
export function jsTransform(
  meta: Omit<Transform, 'accepts' | 'apply'>,
  run: (api: JsTransformApi) => boolean,
): Transform {
  return {
    ...meta,
    accepts: (file) => JS_FILE.test(file) && !DECLARATION_FILE.test(file),
    apply(source, context) {
      const j = jscodeshift.withParser(parserFor(context.file))
      const root = j(source)
      if (!run({ j, root, context })) return undefined
      const printed = root.toSource({
        quote: quoteStyle(source),
        trailingComma: usesTrailingCommas(source),
      })
      const directives = root.find(j.Program).get().node.directives ?? []
      const output = matchSemicolons(
        j,
        source,
        matchDirectives(source, directives, printed),
      )
      return output === source ? undefined : output
    },
  }
}

/** Where a reference sits, which decides the node that can replace it. */
export type ReferenceContext = 'expression' | 'jsx' | 'type' | 'export'

export interface Reference {
  path: ASTPath<any>
  context: ReferenceContext
}

/** Positions where an identifier is a name, not a reference. */
function isNamePosition(path: ASTPath<any>) {
  const parent = path.parent?.node
  if (!parent) return false
  const field = path.name
  switch (parent.type) {
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
      return true
    case 'ExportSpecifier':
      return field === 'exported'
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      return field === 'property' && !parent.computed
    case 'ObjectProperty':
    case 'Property':
    case 'ObjectMethod':
    case 'ClassProperty':
    case 'ClassMethod':
    case 'ClassPrivateProperty':
    case 'TSPropertySignature':
    case 'TSMethodSignature':
    case 'TSEnumMember':
      return field === 'key' && !parent.computed
    case 'TSQualifiedName':
      return field === 'right'
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
      return true
    default:
      return false
  }
}

const TYPE_PARENTS = new Set([
  'TSTypeReference',
  'TSQualifiedName',
  'TSTypeQuery',
  'TSExpressionWithTypeArguments',
  'TSInterfaceHeritage',
  'TSClassImplements',
])

/** Whether `name`, seen from `path`, resolves to a module-level binding. */
export function resolvesToModule(
  path: ASTPath<any>,
  name: string,
  type: boolean,
) {
  const scope = path.scope
  if (!scope) return true
  const found = type ? scope.lookupType?.(name) : scope.lookup(name)
  return !found || found.isGlobal
}

/**
 * Every reference to the module-level binding `name`: identifiers in code,
 * JSX element names and type positions. Shadowed names are skipped.
 */
export function findReferences(
  j: JSCodeshift,
  root: Collection,
  name: string,
): Reference[] {
  const refs: Reference[] = []
  root.find(j.Identifier, { name }).forEach((path: ASTPath<any>) => {
    // JSX names match `Identifier` too: the JSX pass below finds them
    if (path.node.type !== 'Identifier' || isNamePosition(path)) return
    const parent = path.parent?.node
    if (parent?.type === 'ExportSpecifier') {
      const declaration = path.parent.parent?.node
      if (!declaration?.source) refs.push({ path, context: 'export' })
      return
    }
    const type = TYPE_PARENTS.has(parent?.type)
    // A declaration of the same name (a parameter, a local) shadows it.
    if (!resolvesToModule(path, name, type)) return
    refs.push({ path, context: type ? 'type' : 'expression' })
  })
  root.find(j.JSXIdentifier, { name }).forEach((path: ASTPath<any>) => {
    const parent = path.parent?.node
    const isElementName =
      ((parent?.type === 'JSXOpeningElement' ||
        parent?.type === 'JSXClosingElement') &&
        path.name === 'name') ||
      (parent?.type === 'JSXMemberExpression' && path.name === 'object')
    if (!isElementName || !resolvesToModule(path, name, false)) return
    refs.push({ path, context: 'jsx' })
  })
  return refs
}

/**
 * Whether a JSX element name, or a member access inside one
 * (`C.FileUploadParts` in `</C.FileUploadParts.Content>`), is in a closing
 * tag. A closing tag repeats its opening tag, so a flag or a check belongs
 * to the opening tag alone.
 */
export function inClosingTag(path: ASTPath<any>): boolean {
  let name = path
  while (
    name.parent?.node?.type === 'JSXMemberExpression' &&
    name.name === 'object'
  ) {
    name = name.parent
  }
  return name.parent?.node?.type === 'JSXClosingElement'
}

/**
 * Build a dotted name (`['Table', 'Header']`) as the node that fits the
 * reference's position: `Table.Header` as an expression, a JSX member
 * expression or a qualified type name.
 */
export function dotted(
  j: JSCodeshift,
  parts: string[],
  context: Exclude<ReferenceContext, 'export'>,
): any {
  const [first, ...rest] = parts
  if (context === 'jsx') {
    return rest.reduce<any>(
      (object, part) => j.jsxMemberExpression(object, j.jsxIdentifier(part)),
      j.jsxIdentifier(first),
    )
  }
  if (context === 'type') {
    return rest.reduce<any>(
      (left, part) => j.tsQualifiedName(left, j.identifier(part)),
      j.identifier(first),
    )
  }
  return rest.reduce<any>(
    (object, part) => j.memberExpression(object, j.identifier(part)),
    j.identifier(first),
  )
}

/** Replace a reference with a dotted name, fixing `{ Thead }` shorthands. */
export function replaceReference(
  j: JSCodeshift,
  ref: Reference,
  parts: string[],
) {
  const parent = ref.path.parent?.node
  if (
    (parent?.type === 'ObjectProperty' || parent?.type === 'Property') &&
    parent.shorthand &&
    ref.path.name === 'value'
  ) {
    parent.shorthand = false
  }
  // Export specifiers are rewritten by the caller, never replaced here
  ref.path.replace(dotted(j, parts, ref.context as 'expression'))
}

/** The names bound at module level: values and types. */
export function moduleBindings(j: JSCodeshift, root: Collection) {
  const scope = root.find(j.Program).get().scope
  return new Set<string>([
    ...Object.keys(scope.getBindings()),
    ...Object.keys(scope.getTypes?.() ?? {}),
  ])
}

/**
 * JSX children made safe for recast to print as a new list. When a children
 * list changes, recast strips the leading whitespace of every text child
 * with words in it, which drops a space after an element (`<b>a</b> b` →
 * `<b>a</b>b`), and prints a text's line breaks as they are, so a trailing
 * one indents the closing tag. React keeps a space with no line break and
 * drops edge whitespace with one. So a leading space becomes `{' '}`, an
 * edge with a line break its own whitespace node (recast prints it as a
 * line break), and lines inside a text lose the indentation recast adds
 * back; JSX joins them with one space either way.
 */
export function printableChildren(j: JSCodeshift, children: any[]): any[] {
  return children.flatMap((child) => {
    if (child.type !== 'JSXText' || !/\S/.test(child.value)) return [child]
    const [, lead, words, trail] = /^(\s*)([\s\S]*?\S)(\s*)$/.exec(
      child.value,
    ) as RegExpExecArray
    const breaks = (space: string) => space.includes('\n')
    return [
      ...(!lead
        ? []
        : breaks(lead)
          ? [j.jsxText(lead)]
          : [j.jsxExpressionContainer(j.stringLiteral(lead))]),
      j.jsxText(
        words.replace(/\n[ \t]*/g, '\n') + (breaks(trail) ? '' : trail),
      ),
      ...(breaks(trail) ? [j.jsxText(trail)] : []),
    ]
  })
}

/** The names a removed piece of code referred to: identifiers and JSX names. */
export function namesIn(j: JSCodeshift, nodes: any[]): Set<string> {
  const names = new Set<string>()
  for (const node of nodes) {
    j(node)
      .find(j.Identifier)
      .forEach((p: ASTPath<any>) => names.add(p.node.name))
    j(node)
      .find(j.JSXIdentifier)
      .forEach((p: ASTPath<any>) => names.add(p.node.name))
  }
  return names
}

/**
 * Drop the import specifiers of these names that nothing refers to any
 * more, and imports left empty, after removing the code that used them.
 * Side-effect imports and `react` stay.
 */
export function pruneUnusedImports(
  j: JSCodeshift,
  root: Collection,
  names: Set<string>,
) {
  root.find(j.ImportDeclaration).forEach((path: ASTPath<any>) => {
    const specifiers: any[] = path.node.specifiers ?? []
    // The classic JSX runtime needs React in scope with no reference to it
    if (specifiers.length === 0 || path.node.source.value === 'react') return
    const kept = specifiers.filter(
      (s) =>
        !names.has(s.local?.name) ||
        findReferences(j, root, s.local.name).length > 0,
    )
    if (kept.length === specifiers.length) return
    path.node.specifiers = kept
    if (kept.length === 0) removeStatement(path)
  })
}

/** Move a statement's comments to the next one before removing it. */
export function removeStatement(path: ASTPath<any>) {
  const comments = path.node.comments
  if (comments?.length) {
    const body = path.parent.node.body as any[]
    const next = body[body.indexOf(path.node) + 1]
    if (next) next.comments = [...comments, ...(next.comments ?? [])]
  }
  path.prune()
}

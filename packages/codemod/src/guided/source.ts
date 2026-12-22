/**
 * Small edits to a source file by position. The guided flow changes one spot
 * at a time and shows it as a diff, so it splices text instead of
 * reprinting the file: nothing else in it moves.
 */
import jscodeshift from 'jscodeshift'
import { parserFor, quoteStyle } from '../transforms/js'

/** Replace `start`–`end` with `text`. */
export interface Splice {
  start: number
  end: number
  text: string
}

export function splice(source: string, edits: Splice[]): string {
  let out = source
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end)
  }
  return out
}

/** The source without a 1-based line. */
export function withoutLine(source: string, line: number): string {
  const lines = source.split('\n')
  lines.splice(line - 1, 1)
  return lines.join('\n')
}

const SKIP = new Set([
  'loc',
  'start',
  'end',
  'comments',
  'leadingComments',
  'trailingComments',
  'innerComments',
  'extra',
  'tokens',
  'original',
  'errors',
])

/** A node and the nodes around it, innermost last. */
export interface Found {
  node: any
  parents: any[]
}

/** A parsed source, with its nodes in document order. */
export class Source {
  readonly nodes: Found[] = []
  readonly quote: '"' | "'"
  constructor(
    readonly text: string,
    readonly file: string,
  ) {
    const ast = jscodeshift.withParser(parserFor(file))(text).get().node.program
    this.quote = quoteStyle(text) === 'double' ? '"' : "'"
    const walk = (node: any, parents: any[]) => {
      this.nodes.push({ node, parents })
      const inside = [...parents, node]
      for (const key of Object.keys(node)) {
        if (SKIP.has(key)) continue
        const value = node[key]
        for (const child of Array.isArray(value) ? value : [value]) {
          if (child && typeof child.type === 'string') walk(child, inside)
        }
      }
    }
    walk(ast, [])
  }

  of(node: { start: number; end: number }): string {
    return this.text.slice(node.start, node.end)
  }

  /** The first node at or after a line's start that passes. */
  at(line: number, test: (found: Found) => boolean): Found | undefined {
    return this.nodes.find(
      (found) =>
        found.node.loc && found.node.loc.start.line === line && test(found),
    )
  }

  str(value: string): string {
    return `${this.quote}${value}${this.quote}`
  }

  imports(): any[] {
    return this.nodes
      .filter((f) => f.node.type === 'ImportDeclaration')
      .map((f) => f.node)
  }

  /** Whether any binding or reference in the file has this name. */
  uses(name: string): boolean {
    return this.nodes.some(
      ({ node }) =>
        (node.type === 'Identifier' || node.type === 'JSXIdentifier') &&
        node.name === name,
    )
  }
}

export const nameOf = (node: any): string =>
  node?.type === 'JSXMemberExpression'
    ? `${nameOf(node.object)}.${nameOf(node.property)}`
    : (node?.name ?? '')

/** A string literal's value, or a template's without expressions. */
export function literal(node: any): string | undefined {
  if (!node) return undefined
  if (node.type === 'JSXExpressionContainer') return literal(node.expression)
  if (
    (node.type === 'StringLiteral' || node.type === 'Literal') &&
    typeof node.value === 'string'
  ) {
    return node.value
  }
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked
  }
  return undefined
}

export const attributeOf = (opening: any, name: string): any =>
  opening.attributes.find(
    (a: any) => a.type === 'JSXAttribute' && a.name.name === name,
  )

export const hasSpread = (opening: any): boolean =>
  opening.attributes.some((a: any) => a.type === 'JSXSpreadAttribute')

/** Delete an attribute and the space before it. */
export function dropAttribute(source: Source, attribute: any): Splice {
  let start = attribute.start
  while (/\s/.test(source.text[start - 1])) start--
  return { start, end: attribute.end, text: '' }
}

/** Add an attribute after an element's last one (or its name). */
export function addAttribute(
  source: Source,
  opening: any,
  text: string,
): Splice {
  const last = opening.attributes.at(-1)
  if (!last) {
    const end = (opening.typeParameters ?? opening.name).end
    return { start: end, end, text: ` ${text}` }
  }
  let from = last.start
  while (/[^\S\n]/.test(source.text[from - 1])) from--
  const ownLine = source.text[from - 1] === '\n'
  return {
    start: last.end,
    end: last.end,
    text: ownLine
      ? `\n${source.text.slice(from, last.start)}${text}`
      : ` ${text}`,
  }
}

interface Specifier {
  name: string
  local: string
  type: boolean
}

export interface ImportChange {
  /** Names to take out, by module: only when nothing uses them any more. */
  remove?: Array<{ from: string; name: string }>
  add?: Array<{ from: string; name: string; type?: boolean }>
}

/**
 * Change named imports. A declaration that loses its last name goes; an
 * added name joins the module's import, or gets a new one after the others.
 */
export function changeImports(
  text: string,
  file: string,
  change: ImportChange,
): string {
  const source = new Source(text, file)
  const declarations = source.imports()
  const edits: Splice[] = []
  const adds = [...(change.add ?? [])]
  let lastEnd: number | null = null
  for (const node of declarations) {
    lastEnd = node.end
    const from: string = node.source.value
    const typeOnly = node.importKind === 'type'
    const named: Specifier[] = node.specifiers
      .filter((s: any) => s.type === 'ImportSpecifier')
      .map((s: any) => ({
        name: s.imported.name ?? s.imported.value,
        local: s.local.name,
        type: s.importKind === 'type',
      }))
    const others = node.specifiers.length - named.length
    const kept = named.filter(
      (s) =>
        !change.remove?.some((r) => r.from === from && r.name === s.name) ||
        source.nodes.some(
          ({ node: n, parents }) =>
            (n.type === 'Identifier' || n.type === 'JSXIdentifier') &&
            n.name === s.local &&
            !parents.some((p) => p.type === 'ImportDeclaration'),
        ),
    )
    const joined: Specifier[] = []
    for (let i = adds.length - 1; i >= 0; i--) {
      const add = adds[i]
      if (add.from !== from || (typeOnly && !add.type)) continue
      if (
        node.specifiers.some((s: any) => s.type === 'ImportNamespaceSpecifier')
      )
        continue
      adds.splice(i, 1)
      if (named.some((s) => s.name === add.name)) continue
      joined.unshift({
        name: add.name,
        local: add.name,
        type: Boolean(add.type) && !typeOnly,
      })
    }
    if (kept.length === named.length && !joined.length) continue
    const names = [...kept, ...joined]
    if (!names.length && !others) {
      let end = node.end
      if (text[end] === '\n') end++
      edits.push({ start: node.start, end, text: '' })
      continue
    }
    if (others) {
      // `import React, { A } from`: only the braces change
      const body = source.of(node)
      const open = body.indexOf('{')
      const close = body.indexOf('}')
      if (open === -1) {
        adds.push(...joined.map((s) => ({ from, name: s.name, type: s.type })))
        continue
      }
      edits.push({
        start: node.start + open,
        end: node.start + close + 1,
        text: `{ ${names.map(shown).join(', ')} }`,
      })
      continue
    }
    const body = source.of(node)
    const open = body.indexOf('{')
    const close = body.indexOf('}')
    const multiline = body.slice(open, close).includes('\n')
    edits.push({
      start: node.start + open,
      end: node.start + close + 1,
      text:
        multiline && names.length > 1
          ? `{\n${names.map((s) => `  ${shown(s)},`).join('\n')}\n}`
          : `{ ${names.map(shown).join(', ')} }`,
    })
  }
  if (adds.length) {
    const semicolon =
      !declarations.length || text[declarations[0].end - 1] === ';' ? ';' : ''
    const groups = new Map<string, ImportChange['add']>()
    for (const add of adds) {
      groups.set(add.from, [...(groups.get(add.from) ?? []), add])
    }
    const lines = [...groups].map(([from, names]) => {
      const types = (names ?? []).every((n) => n.type)
      const list = (names ?? [])
        .map((n) => (n.type && !types ? `type ${n.name}` : n.name))
        .join(', ')
      return `import ${types ? 'type ' : ''}{ ${list} } from ${source.str(from)}${semicolon}`
    })
    edits.push(
      lastEnd === null
        ? { start: 0, end: 0, text: `${lines.join('\n')}\n` }
        : { start: lastEnd, end: lastEnd, text: `\n${lines.join('\n')}` },
    )
  }
  return splice(text, edits)
}

const shown = (s: Specifier) =>
  `${s.type ? 'type ' : ''}${s.name === s.local ? s.name : `${s.name} as ${s.local}`}`

/** How this file spells a path into `styled-system`: `@/styled-system/css`. */
export function styledSystemPath(source: Source, folder: string): string {
  for (const node of source.imports()) {
    const match = /^(.*styled-system)(?:\/|$)/.exec(node.source.value)
    if (match) return `${match[1]}/${folder}`
  }
  return `styled-system/${folder}`
}

/**
 * TODO comments for flags:
 * `// TODO(cerberus-v2): <what to do> <guide link> [<rule id>]` above the
 * flagged line, in the comment syntax of the file and of the spot
 * (`{/* … *\/}` between JSX children). A comment that is already there is
 * kept, so a second run adds nothing; one from a codemod older than rule ids
 * gets its id.
 */
import { diffArrays } from 'diff'
import jscodeshift from 'jscodeshift'
import { JS_FILE, parserFor } from './transforms/js'

export const TODO_TAG = 'TODO(cerberus-v2):'

export type CommentSyntax = 'js' | 'jsx' | 'css' | 'html'

/** The comment syntax of a file, or `null` when it has none we write. */
export function fileCommentSyntax(file: string): CommentSyntax | null {
  if (JS_FILE.test(file)) return 'js'
  if (/\.s?css$/.test(file)) return 'css'
  if (/\.html?$/.test(file)) return 'html'
  return null
}

/** A flag message on one line, with single spaces. */
export function oneLine(message: string): string {
  return message.replace(/\s+/g, ' ').trim()
}

/**
 * The comment body, made safe to sit on one line inside any comment. The
 * rule id goes last, in brackets, so the message reads first.
 */
export function todoText(message: string, url: string, rule?: string): string {
  return `${TODO_TAG} ${oneLine(message)} ${url}${rule ? ` [${rule}]` : ''}`
    .replaceAll('*/', '* /')
    .replaceAll('-->', '-- >')
}

export function todoComment(
  syntax: CommentSyntax,
  message: string,
  url: string,
  rule?: string,
): string {
  const text = todoText(message, url, rule)
  switch (syntax) {
    case 'js':
      return `// ${text}`
    case 'jsx':
      return `{/* ${text} */}`
    case 'css':
      return `/* ${text} */`
    case 'html':
      return `<!-- ${text} -->`
  }
}

/** Maps 1-based lines between two versions of a file, both ways. */
export interface LineMap {
  forward(line: number): number
  backward(line: number): number
}

export const IDENTITY_MAP: LineMap = {
  forward: (line) => line,
  backward: (line) => line,
}

function arrayMap(forward: number[], backward: number[]): LineMap {
  // Arrays hold 0-based lines; clamp what falls outside to the ends
  const pick = (list: number[], line: number) =>
    line < 1 ? line : list[Math.min(line, list.length) - 1] + 1
  return {
    forward: (line) => pick(forward, line),
    backward: (line) => pick(backward, line),
  }
}

/**
 * A line map from a line diff. Unchanged lines map exactly. A line inside a
 * rewritten block maps to the line at the same place in the new block, or
 * its last line; a deleted line maps to the line that follows it.
 */
export function diffLineMap(before: string, after: string): LineMap {
  if (before === after) return IDENTITY_MAP
  const a = before.split('\n')
  const b = after.split('\n')
  const forward = new Array<number>(a.length)
  const backward = new Array<number>(b.length)
  const parts = diffArrays(a, b)
  let i = 0
  let k = 0
  for (let p = 0; p < parts.length; p++) {
    if (!parts[p].added && !parts[p].removed) {
      for (let t = 0; t < parts[p].value.length; t++) {
        forward[i + t] = k + t
        backward[k + t] = i + t
      }
      i += parts[p].value.length
      k += parts[p].value.length
      continue
    }
    let removed = 0
    let added = 0
    for (; p < parts.length && (parts[p].added || parts[p].removed); p++) {
      if (parts[p].added) added += parts[p].value.length
      else removed += parts[p].value.length
    }
    p--
    for (let t = 0; t < removed; t++) {
      forward[i + t] = Math.min(
        k + Math.min(t, Math.max(added - 1, 0)),
        b.length - 1,
      )
    }
    for (let t = 0; t < added; t++) {
      backward[k + t] = Math.min(
        i + Math.min(t, Math.max(removed - 1, 0)),
        a.length - 1,
      )
    }
    i += removed
    k += added
  }
  return arrayMap(forward, backward)
}

/** `second` after `first`. */
export function composeLineMaps(first: LineMap, second: LineMap): LineMap {
  return {
    forward: (line) => second.forward(first.forward(line)),
    backward: (line) => first.backward(second.backward(line)),
  }
}

export interface TodoRequest {
  /** 1-based line of the flagged code. */
  line: number
  message: string
  url: string
  /** The flag's rule id, written at the end of the comment. */
  rule?: string
}

export interface TodoResult {
  source: string
  /** From the source given to the source returned. */
  map: LineMap
  /** Per request: the comment above its line, or `null` without a syntax. */
  comments: Array<string | null>
  /** How many comments were added (existing ones are kept, not counted). */
  added: number
}

const KEYS_TO_SKIP = new Set([
  'loc',
  'type',
  'start',
  'end',
  'comments',
  'leadingComments',
  'trailingComments',
  'innerComments',
  'extra',
  'tokens',
])

/** The chain of nodes from the root down to the deepest one that holds `offset`. */
function nodesAt(root: any, offset: number): any[] {
  const chain: any[] = []
  let node = root
  while (node) {
    chain.push(node)
    let next: any
    for (const key of Object.keys(node)) {
      if (KEYS_TO_SKIP.has(key)) continue
      const value = node[key]
      for (const child of Array.isArray(value) ? value : [value]) {
        if (
          child &&
          typeof child.type === 'string' &&
          typeof child.start === 'number' &&
          child.start <= offset &&
          offset < child.end
        ) {
          next = child
          break
        }
      }
      if (next) break
    }
    node = next
  }
  return chain
}

const JSX_PARENTS = new Set(['JSXElement', 'JSXFragment'])
const JSX_CLOSING = new Set(['JSXClosingElement', 'JSXClosingFragment'])
const STRINGS = new Set([
  'TemplateLiteral',
  'StringLiteral',
  'Literal',
  'JSXText',
  'DirectiveLiteral',
])

class Lines {
  readonly starts: number[] = [0]
  constructor(readonly text: string) {
    for (let i = 0; i < text.length; i++) {
      if (text.charCodeAt(i) === 10) this.starts.push(i + 1)
    }
  }
  /** Offset of the first non-blank character of a 1-based line. */
  firstChar(line: number) {
    const start = this.starts[line - 1]
    const indent = /^[ \t]*/.exec(this.text.slice(start))![0].length
    return start + indent
  }
  lineOf(offset: number) {
    let low = 0
    let high = this.starts.length - 1
    while (low < high) {
      const mid = (low + high + 1) >> 1
      if (this.starts[mid] <= offset) low = mid
      else high = mid - 1
    }
    return low + 1
  }
}

/**
 * Where the comment for a JS/TS line goes, and in which syntax. A line that
 * starts inside a string, a template literal or a block comment moves up to
 * where that starts. A line between JSX children gets `{/* … *\/}`.
 */
function jsPlacement(
  lines: Lines,
  ast: any,
  line: number,
): { line: number; syntax: CommentSyntax } {
  for (;;) {
    const offset = lines.firstChar(line)
    // recast keeps comments on the nodes; the token list has them all
    const comment = ast.tokens.find(
      (t: any) =>
        t.type === 'CommentBlock' && t.start < offset && offset < t.end,
    )
    if (comment) {
      line = lines.lineOf(comment.start)
      continue
    }
    const chain = nodesAt(ast.program, offset)
    const deepest = chain[chain.length - 1]
    if (deepest.type === 'JSXText') return { line, syntax: 'jsx' }
    const string = [...chain]
      .reverse()
      .find((node) => STRINGS.has(node.type) && node.start < offset)
    if (string) {
      line = lines.lineOf(string.start)
      continue
    }
    // The outermost node that starts the line, and what holds it
    const index = chain.findIndex((node) => node.start === offset)
    const starting = index >= 0 ? chain[index] : undefined
    const parent = index > 0 ? chain[index - 1] : undefined
    if (
      starting &&
      (JSX_CLOSING.has(starting.type) ||
        (JSX_PARENTS.has(parent?.type) && parent.children.includes(starting)))
    ) {
      return { line, syntax: 'jsx' }
    }
    return { line, syntax: 'js' }
  }
}

/** In HTML, a line that starts inside a tag moves up to where the tag opens. */
function htmlPlacement(lines: Lines, line: number) {
  const offset = lines.firstChar(line)
  const before = lines.text.slice(0, offset)
  const open = before.lastIndexOf('<')
  return open > before.lastIndexOf('>') ? lines.lineOf(open) : line
}

/**
 * The 0-based index of the comment in the run of TODO comments right above
 * `line` that already holds this message, or `-1`. The link and the rule id
 * aren't compared, so a moved guide section adds nothing.
 */
function existingTodo(lineTexts: string[], line: number, message: string) {
  const prefix = todoText(message, '')
  // The line itself too, in case a flag points at a TODO comment
  const start = lineTexts[line - 1].includes(TODO_TAG) ? line - 1 : line - 2
  for (let i = start; i >= 0 && lineTexts[i].includes(TODO_TAG); i--) {
    if (lineTexts[i].includes(prefix)) return i
  }
  return -1
}

/** A TODO comment already in a file. */
export interface FoundTodo {
  /** 1-based line of the comment. */
  commentLine: number
  /** 1-based line of the code under its run of TODO comments. */
  line: number
  /** The comment as written, trimmed. */
  comment: string
  message: string
  /** The guide link, or `''` when the comment has none. */
  url: string
  /** The rule id at the end, or `null` when the comment has none. */
  rule: string | null
}

// Comment ends and the guide link are cut off with string methods, not a
// regular expression: patterns such as `\s*…\s*$` slow down a lot on long
// runs of spaces.

/** A comment's text without its closing `*\/`, `*\/}`, `-->` or `--!>`. */
function withoutCommentEnd(text: string): string {
  let rest = text.trimEnd()
  if (rest.endsWith('}') && rest.slice(0, -1).trimEnd().endsWith('*/')) {
    rest = rest.slice(0, -1).trimEnd()
  }
  for (const end of ['*/', '-->', '--!>']) {
    if (rest.endsWith(end)) return rest.slice(0, -end.length)
  }
  return rest
}

/** A TODO's body without the `[rule-id]` that ends it, and that id. */
function splitRule(body: string): { body: string; rule: string | null } {
  const match = / \[([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\]$/.exec(body)
  return match
    ? { body: body.slice(0, match.index).trimEnd(), rule: match[1] }
    : { body, rule: null }
}

/** A TODO's message and the guide link that ends it, if any. */
function splitUrl(body: string): { message: string; url: string } {
  // The link is the end of the last word, from its first `http(s)://`
  let word = body.length
  while (word > 0 && !/\s/.test(body[word - 1])) word--
  const start = body.slice(word).search(/https?:\/\//)
  if (start === -1) return { message: body, url: '' }
  return {
    message: body.slice(0, word + start).trimEnd(),
    url: body.slice(word + start),
  }
}

/** Every `TODO(cerberus-v2):` comment in a source, in order. */
export function findTodos(source: string): FoundTodo[] {
  const lines = source.split('\n')
  const found: FoundTodo[] = []
  lines.forEach((text, index) => {
    const at = text.indexOf(TODO_TAG)
    if (at === -1) return
    let line = index + 1
    while (line - 1 < lines.length && lines[line - 1].includes(TODO_TAG)) line++
    const { body, rule } = splitRule(
      withoutCommentEnd(text.slice(at + TODO_TAG.length)).trim(),
    )
    found.push({
      commentLine: index + 1,
      line,
      comment: text.trim(),
      ...splitUrl(body),
      rule,
    })
  })
  return found
}

/**
 * Add a TODO comment above each requested line, unless it is already there.
 * One that is there without a rule id (from an older codemod) is rewritten
 * with it, on the same line.
 */
export function insertTodos(
  source: string,
  file: string,
  requests: TodoRequest[],
): TodoResult {
  const syntax = fileCommentSyntax(file)
  if (!syntax || requests.length === 0) {
    return {
      source,
      map: IDENTITY_MAP,
      comments: requests.map(() => null),
      added: 0,
    }
  }
  const lines = new Lines(source)
  const lineTexts = source.split('\n')
  const ast =
    syntax === 'js'
      ? jscodeshift.withParser(parserFor(file))(source).get().node
      : undefined

  // Comments to add, by the line they go above
  const additions = new Map<number, string[]>()
  // Comments without a rule id to rewrite, by 0-based line
  const upgrades = new Map<number, string>()
  const comments = requests.map((request) => {
    let line = Math.min(Math.max(request.line, 1), lineTexts.length)
    let kind = syntax
    if (ast) ({ line, syntax: kind } = jsPlacement(lines, ast, line))
    else if (syntax === 'html') line = htmlPlacement(lines, line)
    const comment = todoComment(
      kind,
      request.message,
      request.url,
      request.rule,
    )
    const pending = additions.get(line) ?? []
    const existing = existingTodo(lineTexts, line, request.message)
    if (existing === -1) {
      if (!pending.includes(comment)) {
        pending.push(comment)
        additions.set(line, pending)
      }
    } else if (
      request.rule &&
      findTodos(lineTexts[existing])[0].rule === null
    ) {
      upgrades.set(existing, comment)
    }
    return comment
  })

  const output: string[] = []
  const forward = new Array<number>(lineTexts.length)
  const backward: number[] = []
  let added = 0
  lineTexts.forEach((text, index) => {
    const indent = /^[ \t]*/.exec(text)![0]
    for (const comment of additions.get(index + 1) ?? []) {
      output.push(`${indent}${comment}`)
      backward.push(index)
      added++
    }
    forward[index] = output.length
    backward.push(index)
    const upgrade = upgrades.get(index)
    output.push(upgrade === undefined ? text : `${indent}${upgrade}`)
  })
  return {
    source: output.join('\n'),
    map: added ? arrayMap(forward, backward) : IDENTITY_MAP,
    comments,
    added,
  }
}

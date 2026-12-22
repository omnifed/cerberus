/**
 * Small, comment-keeping edits to the files the install changes:
 * `pnpm-workspace.yaml` (catalog entries, `allowBuilds`,
 * `minimumReleaseAgeExclude`) and a `package.json` with catalogs. Only the
 * lines that change are rewritten; everything else stays as written.
 */

interface YamlLine {
  indent: number
  /** The key, unquoted, when the line is `key: value`. */
  key?: string
  /** The key as written (quotes and all). */
  rawKey?: string
  /** The value after the colon, without a trailing comment. */
  value?: string
  /** `- item`: the item, unquoted. */
  item?: string
  blank: boolean
}

const KEY_LINE =
  /^(\s*)('(?:[^']|'')*'|"(?:[^"\\]|\\.)*"|[^\s#'"-][^:#]*?|-[^\s:#][^:#]*?)\s*:(?:\s+(.*?))?\s*$/

function stripComment(line: string): string {
  let quote: string | null = null
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) {
      if (c === quote) quote = null
    } else if (c === "'" || c === '"') quote = c
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd()
    }
  }
  return line.trimEnd()
}

export function unquote(text: string): string {
  if (/^'.*'$/.test(text)) return text.slice(1, -1).replace(/''/g, "'")
  if (/^".*"$/.test(text)) return JSON.parse(text) as string
  return text
}

function parseLine(raw: string): YamlLine {
  const line = stripComment(raw)
  const indent = raw.length - raw.trimStart().length
  if (!line.trim()) return { indent, blank: true }
  const trimmed = line.trim()
  if (trimmed.startsWith('- ') || trimmed === '-') {
    return { indent, item: unquote(trimmed.slice(1).trim()), blank: false }
  }
  const match = KEY_LINE.exec(line)
  if (!match) return { indent, blank: false }
  return {
    indent,
    rawKey: match[2],
    key: unquote(match[2]),
    value: match[3] ?? '',
    blank: false,
  }
}

/** A key's block: the header line and the lines under it, `[from, to)`. */
interface Block {
  header: number
  indent: number
  from: number
  to: number
}

function blockOf(lines: YamlLine[], header: number): Block {
  const indent = lines[header].indent
  let to = header + 1
  let last = header + 1
  for (; to < lines.length; to++) {
    const line = lines[to]
    if (line.blank) continue
    // A list may sit at its key's indent: `key:\n- a`
    const nested =
      line.indent > indent ||
      (line.item !== undefined && line.indent === indent)
    if (!nested) break
    last = to + 1
  }
  return { header, indent, from: header + 1, to: last }
}

/** The block of `keys` (a path of nested keys), or null. */
function findBlock(lines: YamlLine[], keys: string[]): Block | null {
  let from = 0
  let to = lines.length
  let parent = -1
  let block: Block | null = null
  for (const key of keys) {
    const at = lines.findIndex(
      (line, i) =>
        i >= from &&
        i < to &&
        line.key === key &&
        line.indent > parent &&
        // A direct child: nothing shallower between the parent and it
        lines
          .slice(from, i)
          .every((other) => other.blank || other.indent >= line.indent),
    )
    if (at === -1) return null
    block = blockOf(lines, at)
    from = block.from
    to = block.to
    parent = block.indent
  }
  return block
}

/** The indent of a block's children, or its header's plus two. */
function childIndent(lines: YamlLine[], block: Block): number {
  const child = lines.slice(block.from, block.to).find((line) => !line.blank)
  return child ? child.indent : block.indent + 2
}

// `*` and `>` start an alias and a block scalar, so they need quotes
const PLAIN = /^[\w^~.<=][^\s#]*$/

/** A scalar as YAML writes it: plain when it can be, else single-quoted. */
export function yamlScalar(text: string): string {
  return PLAIN.test(text) &&
    // A final colon would make it a key
    !text.endsWith(':') &&
    !/^(?:true|false|null|~|yes|no)$/i.test(text)
    ? text
    : `'${text.replace(/'/g, "''")}'`
}

const yamlKey = (name: string) => (/^[\w-]+$/.test(name) ? name : `'${name}'`)

function trailing(raw: string): string {
  const comment = raw.slice(stripComment(raw).length)
  return comment.trim() ? ` ${comment.trim()}` : ''
}

class YamlDoc {
  raw: string[]
  lines: YamlLine[]
  readonly newline: string
  constructor(source: string) {
    this.newline = source.includes('\r\n') ? '\r\n' : '\n'
    this.raw = source.split(/\r?\n/)
    // A final newline leaves an empty last line: drop it, add it back at the end
    if (this.raw.length && this.raw.at(-1) === '') this.raw.pop()
    this.lines = this.raw.map(parseLine)
  }
  reparse() {
    this.lines = this.raw.map(parseLine)
  }
  insert(at: number, rows: string[]) {
    this.raw.splice(at, 0, ...rows)
    this.reparse()
  }
  find(keys: string[]) {
    return findBlock(this.lines, keys)
  }
  /** Set `key: value` in a block, adding the key when it isn't there. */
  set(block: Block, key: string, value: string) {
    const at = this.lines.findIndex(
      (line, i) =>
        i >= block.from &&
        i < block.to &&
        line.key === key &&
        line.indent === childIndent(this.lines, block),
    )
    if (at !== -1) {
      const line = this.lines[at]
      this.raw[at] =
        `${' '.repeat(line.indent)}${line.rawKey}: ${value}${trailing(this.raw[at])}`
      this.reparse()
      return
    }
    this.insert(block.to, [
      `${' '.repeat(childIndent(this.lines, block))}${yamlKey(key)}: ${value}`,
    ])
  }
  /** Add a top-level block at the end. */
  append(rows: string[]) {
    const gap = this.raw.length && this.raw.at(-1)?.trim() ? [''] : []
    this.insert(this.raw.length, [...gap, ...rows])
  }
  toString() {
    return this.raw.join(this.newline) + this.newline
  }
}

/** `[a, 'b']` → `['a', 'b']`, for a flow list or map written on one line. */
function flowItems(value: string): string[] {
  const inner = value
    .trim()
    .replace(/^[[{]|[\]}]$/g, '')
    .trim()
  if (!inner) return []
  return inner.split(',').map((part) => unquote(part.trim()))
}

/**
 * Set catalog entries in `pnpm-workspace.yaml` (or `.yarnrc.yml`): the
 * `default` catalog is `catalog:` (or `catalogs: default:`), the others
 * `catalogs: <name>:`. An entry is rewritten in place; a missing one is added
 * at the end of its catalog, and a missing catalog at the end of the file.
 */
export function setYamlCatalogs(
  source: string,
  catalogs: Map<string, Array<{ name: string; spec: string }>>,
): string {
  const doc = new YamlDoc(source)
  for (const [name, entries] of catalogs) {
    let block =
      name === 'default'
        ? (doc.find(['catalog']) ?? doc.find(['catalogs', 'default']))
        : doc.find(['catalogs', name])
    if (!block) {
      const parent = doc.find(['catalogs'])
      if (name === 'default' && !parent) {
        doc.append(['catalog:'])
        block = doc.find(['catalog']) as Block
      } else if (parent) {
        const indent = childIndent(doc.lines, parent)
        doc.insert(parent.to, [`${' '.repeat(indent)}${yamlKey(name)}:`])
        block = doc.find(['catalogs', name]) as Block
      } else {
        doc.append(['catalogs:', `  ${yamlKey(name)}:`])
        block = doc.find(['catalogs', name]) as Block
      }
    }
    for (const entry of entries) {
      doc.set(block, entry.name, yamlScalar(entry.spec))
      block = (
        name === 'default'
          ? (doc.find(['catalog']) ?? doc.find(['catalogs', 'default']))
          : doc.find(['catalogs', name])
      ) as Block
    }
  }
  return doc.toString()
}

/** Set `key: true` for each name in a top-level map (`allowBuilds`). */
export function mergeYamlMap(
  source: string,
  key: string,
  names: string[],
): string {
  const doc = new YamlDoc(source)
  let block = doc.find([key])
  if (block) {
    const value = doc.lines[block.header].value ?? ''
    if (value.trim()) {
      // `allowBuilds: {}`, or one written inline: rewrite it as a block
      const kept = flowItems(value).map((pair) => {
        const [name, setting] = pair
          .split(':')
          .map((part) => unquote(part.trim()))
        return `  ${yamlKey(name)}: ${setting ?? 'true'}`
      })
      doc.raw.splice(
        block.header,
        1,
        `${doc.lines[block.header].rawKey}:`,
        ...kept,
      )
      doc.reparse()
      block = doc.find([key]) as Block
    }
  } else {
    doc.append([`${key}:`])
    block = doc.find([key]) as Block
  }
  for (const name of names) {
    doc.set(block, name, 'true')
    block = doc.find([key]) as Block
  }
  return doc.toString()
}

/** Add each item to a top-level list (`minimumReleaseAgeExclude`) once. */
export function mergeYamlList(
  source: string,
  key: string,
  items: string[],
): string {
  const doc = new YamlDoc(source)
  let block = doc.find([key])
  if (block) {
    const value = doc.lines[block.header].value ?? ''
    if (value.trim()) {
      const kept = flowItems(value).map((item) => `  - ${yamlScalar(item)}`)
      doc.raw.splice(
        block.header,
        1,
        `${doc.lines[block.header].rawKey}:`,
        ...kept,
      )
      doc.reparse()
      block = doc.find([key]) as Block
    }
  } else {
    doc.append([`${key}:`])
    block = doc.find([key]) as Block
  }
  const existing = doc.lines
    .slice(block.from, block.to)
    .flatMap((line) => (line.item === undefined ? [] : [line.item]))
  const indent =
    doc.lines
      .slice(block.from, block.to)
      .find((line) => line.item !== undefined)?.indent ?? block.indent + 2
  const added = items
    .filter((item) => !existing.includes(item))
    .map((item) => `${' '.repeat(indent)}- ${yamlScalar(item)}`)
  if (added.length) doc.insert(block.to, added)
  return doc.toString()
}

/**
 * Set catalog entries in a `package.json` that has them (`catalog`,
 * `catalogs`, or either under `workspaces`), keeping its indent.
 */
export function setJsonCatalogs(
  source: string,
  catalogs: Map<string, Array<{ name: string; spec: string }>>,
): string {
  const pkg = JSON.parse(source) as Record<string, any>
  const indent = /^[ \t]+/m.exec(source)?.[0] ?? '  '
  const home =
    pkg.workspaces &&
    typeof pkg.workspaces === 'object' &&
    !Array.isArray(pkg.workspaces) &&
    (pkg.workspaces.catalog || pkg.workspaces.catalogs)
      ? pkg.workspaces
      : pkg
  for (const [name, entries] of catalogs) {
    // New objects, not assignments: a `__proto__` name stays a plain key
    const merge = (catalog: Record<string, string> = {}) =>
      Object.fromEntries([
        ...Object.entries(catalog),
        ...entries.map((entry) => [entry.name, entry.spec]),
      ])
    if (name === 'default' && (home.catalog || !home.catalogs?.default)) {
      home.catalog = merge(home.catalog)
    } else {
      home.catalogs = {
        ...home.catalogs,
        [name]: merge(home.catalogs?.[name]),
      }
    }
  }
  return JSON.stringify(pkg, null, indent) + (source.endsWith('\n') ? '\n' : '')
}

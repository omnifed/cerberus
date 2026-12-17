/**
 * Collects the public exports of a TypeScript module graph by following its
 * `export` statements, without type-checking. Used to compare the v1.9.0 and
 * v2 exports of `@cerberus-design/react` (TypeScript 7 has no JS API).
 */
import jscodeshift from 'jscodeshift'
import path from 'node:path'

export type ExportKind = 'value' | 'type'

export interface ExportInfo {
  kind: ExportKind
  /** The module that declares it (`null` for a package re-export). */
  file: string | null
  /** Its name in that module. */
  local: string
}

/** Returns a file's source, or `null` when it doesn't exist. */
export type ReadSource = (file: string) => string | null

const j = jscodeshift.withParser('tsx')
const EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']

function resolve(from: string, specifier: string, read: ReadSource) {
  const base = path.posix.join(path.posix.dirname(from), specifier)
  for (const ext of EXTENSIONS) {
    const file = base + ext
    if (/\.tsx?$/.test(file) && read(file) !== null) return file
  }
  throw new Error(`Cannot resolve ${specifier} from ${from}`)
}

function declarationNames(decl: any): Array<[string, ExportKind]> {
  switch (decl.type) {
    case 'VariableDeclaration':
      return decl.declarations
        .filter((d: any) => d.id.type === 'Identifier')
        .map((d: any) => [d.id.name, 'value'])
    case 'TSInterfaceDeclaration':
    case 'TSTypeAliasDeclaration':
      return [[decl.id.name, 'type']]
    default:
      return decl.id ? [[decl.id.name, 'value']] : []
  }
}

interface Binding {
  kind: ExportKind
  /** For an import: where it comes from and its exported name. */
  source?: string
  imported?: string
}

/** The module-level bindings, to classify and trace `export { X }`. */
function localBindings(program: any): Map<string, Binding> {
  const bindings = new Map<string, Binding>()
  for (const node of program.body) {
    const decl =
      node.type === 'ExportNamedDeclaration' ? node.declaration : node
    if (!decl) continue
    if (decl.type === 'ImportDeclaration') {
      for (const s of decl.specifiers ?? []) {
        const typeOnly = decl.importKind === 'type' || s.importKind === 'type'
        bindings.set(s.local.name, {
          kind: typeOnly ? 'type' : 'value',
          source: decl.source.value,
          imported: s.imported?.name,
        })
      }
      continue
    }
    for (const [name, kind] of declarationNames(decl)) {
      bindings.set(name, { kind })
    }
  }
  return bindings
}

// Parsed programs per reader: v1 (git) and v2 (disk) share file paths.
const parsed = new WeakMap<ReadSource, Map<string, any>>()
function parse(file: string, read: ReadSource) {
  const programs = parsed.get(read) ?? new Map<string, any>()
  parsed.set(read, programs)
  let program = programs.get(file)
  if (!program) {
    program = j(read(file) as string).get().node.program
    programs.set(file, program)
  }
  return program
}

/** Every name exported by `entry`, following re-exports. */
export function collectExports(
  entry: string,
  read: ReadSource,
  cache = new Map<string, Map<string, ExportInfo>>(),
): Map<string, ExportInfo> {
  const cached = cache.get(entry)
  if (cached) return cached
  const exports = new Map<string, ExportInfo>()
  cache.set(entry, exports)

  const program = parse(entry, read)
  const bindings = localBindings(program)
  // A package re-export (`export { x } from '@ark-ui/react'`) names its
  // exports itself; only relative modules are followed.
  const from = (specifier: string) =>
    specifier.startsWith('.')
      ? collectExports(resolve(entry, specifier, read), read, cache)
      : new Map<string, ExportInfo>()
  const external = (kind: ExportKind, local: string): ExportInfo => ({
    kind,
    file: null,
    local,
  })

  for (const node of program.body) {
    if (node.type === 'ExportAllDeclaration') {
      if (node.exported) {
        exports.set(node.exported.name, external('value', node.exported.name))
      } else {
        for (const [name, info] of from(node.source.value)) {
          if (name !== 'default') exports.set(name, info)
        }
      }
    } else if (node.type === 'ExportNamedDeclaration') {
      if (node.declaration) {
        for (const [name, kind] of declarationNames(node.declaration)) {
          exports.set(name, { kind, file: entry, local: name })
        }
      }
      for (const s of node.specifiers ?? []) {
        const typeOnly = node.exportKind === 'type' || s.exportKind === 'type'
        const local: string = s.local?.name ?? s.exported.name
        let info: ExportInfo
        if (node.source) {
          info = from(node.source.value).get(local) ?? external('value', local)
        } else {
          const binding = bindings.get(local)
          info =
            binding?.source && binding.imported
              ? (from(binding.source).get(binding.imported) ??
                external(binding.kind, local))
              : { kind: binding?.kind ?? 'value', file: entry, local }
        }
        exports.set(
          s.exported.name,
          typeOnly ? { ...info, kind: 'type' } : info,
        )
      }
    }
  }
  return exports
}

/**
 * The members of a namespace-style export: the keys of an object literal it
 * is declared as, plus every `Name.Member = …` assignment in its module. Each
 * member maps to the identifier it points at, or `null` for anything else.
 */
export function namespaceMembers(
  info: ExportInfo,
  read: ReadSource,
): Record<string, string | null> {
  const members: Record<string, string | null> = {}
  if (!info.file || info.kind !== 'value') return members
  const root = j(read(info.file) as string)
  const valueName = (node: any) =>
    node?.type === 'Identifier' ? (node.name as string) : null
  root
    .find(j.VariableDeclarator, { id: { name: info.local } })
    .forEach((p: any) => {
      const init = p.node.init
      if (init?.type !== 'ObjectExpression') return
      for (const prop of init.properties) {
        if (prop.key?.type === 'Identifier') {
          members[prop.key.name] = valueName(prop.value)
        }
      }
    })
  root
    .find(j.AssignmentExpression, {
      left: { type: 'MemberExpression', object: { name: info.local } },
    })
    .forEach((p: any) => {
      const key = p.node.left.property
      if (key.type === 'Identifier') members[key.name] = valueName(p.node.right)
    })
  return Object.fromEntries(
    Object.entries(members).sort(([a], [b]) => a.localeCompare(b)),
  )
}

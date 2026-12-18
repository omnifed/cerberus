/**
 * Rewrites what a file imports from Cerberus React by a rename table: flat
 * parts become namespace parts (`Thead` → `Table.Header`), renamed names are
 * renamed, `*Parts` objects become their namespace and renamed namespace
 * members follow. Shared by `v2/imports` and `v2/props`.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import type { TransformContext } from '../types'
import {
  dotted,
  findReferences,
  inClosingTag,
  lineOf,
  moduleBindings,
  removeStatement,
  replaceReference,
  resolvesToModule,
  type Reference,
} from './js'
import { guide } from '../guide'
import type { FlagTarget, Target } from './v2/rename-table'

/** `@cerberus-design/react`, `@cerberus/react` and their deep paths. */
export const CERBERUS_SOURCE =
  /^(@cerberus-design\/react|@cerberus\/react)(?:\/([a-z0-9-]+))?$/

export function isCerberusSource(value: unknown): value is string {
  return typeof value === 'string' && CERBERUS_SOURCE.test(value)
}

type MemberRename = string | FlagTarget

export interface ImportRewrite {
  table: ReadonlyMap<string, Target>
  /** Renamed members, keyed by v1 namespace or `*Parts` object. */
  members: Record<string, Record<string, MemberRename>>
  /** Deep import folders that moved. */
  deepPaths?: Record<string, string>
  /** Names that moved from one deep import folder to another. */
  deepMoves?: Record<string, Record<string, string>>
}

interface NamespaceImport {
  local: string
  typeOnly: boolean
  /** The specifier, to drop its `type` modifier when a value needs it. */
  specifier: any
  declarationTypeOnly: boolean
}

const CLASH_URL = guide('5-component-namespaces')
const MENU_URL = guide('menu')

/** The local name tried when a v2 namespace's name is taken: `CerberusTable`. */
export const aliasFor = (ns: string) => `Cerberus${ns}`

/**
 * Whether a reference to an `asChild` target can keep v1's behavior: a JSX
 * element name gets `asChild`, and a type is the same. A value (`as={X}`, a
 * component map, an export) can't.
 */
function asChildUse(ref: Reference, node: ASTPath<any>) {
  if (ref.context === 'type') return true
  // A JSX name is found as an identifier too: go by where it sits
  const parent = node.parent?.node?.type
  return parent === 'JSXOpeningElement' || parent === 'JSXClosingElement'
}

/** Put `asChild` last on the element `name` opens, dropping the user's. */
function forceAsChild(j: JSCodeshift, name: ASTPath<any>) {
  const opening = name.parent?.node
  if (opening?.type !== 'JSXOpeningElement') return
  opening.attributes = opening.attributes.filter(
    (a: any) => !(a.type === 'JSXAttribute' && a.name.name === 'asChild'),
  )
  opening.attributes.push(j.jsxAttribute(j.jsxIdentifier('asChild')))
}

const asChildFlag = (from: string, to: string) =>
  `${from} was <${to} asChild> in v1 and is gone in v2. This use isn't a JSX element, so asChild can't be added: render <${to} asChild {...props} /> here instead.`

/** The imported name of an import or export specifier. */
const nameOf = (node: any): string => node?.name ?? node?.value

export function rewriteCerberusImports(
  j: JSCodeshift,
  root: Collection,
  context: TransformContext,
  options: ImportRewrite,
): boolean {
  const { table, members, deepPaths = {}, deepMoves = {} } = options
  let changed = false
  const bindings = moduleBindings(j, root)
  const program = root.find(j.Program).get()

  const findCerberusImports = () =>
    root
      .find(j.ImportDeclaration)
      .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))

  // Deep import folders that moved: `/button` → `/buttons`
  const moveDeepPath = (node: any) => {
    const match = CERBERUS_SOURCE.exec(node.source.value)
    const moved = match?.[2] && deepPaths[match[2]]
    if (!match || !moved) return
    const next = `${match[1]}/${moved}`
    context.edit(lineOf(node), node.source.value, next)
    node.source = j.stringLiteral(next)
    changed = true
  }
  // Names that moved to another folder: `/file-upload` → `/file-status`
  const splitMovedNames = (path: ASTPath<any>) => {
    const match = CERBERUS_SOURCE.exec(path.node.source.value)
    const moves = match?.[2] ? deepMoves[match[2]] : undefined
    if (!match || !moves) return
    const groups = new Map<string, any[]>()
    const kept = path.node.specifiers.filter((s: any) => {
      // The name in the module: `imported` on an import, `local` on an export
      const imported =
        s.type === 'ImportSpecifier'
          ? nameOf(s.imported)
          : s.type === 'ExportSpecifier'
            ? nameOf(s.local)
            : ''
      const to = Object.hasOwn(moves, imported) ? moves[imported] : undefined
      if (!to) return true
      groups.set(to, [...(groups.get(to) ?? []), s])
      context.edit(lineOf(s), `${match[0]} ${imported}`, `${match[1]}/${to}`)
      return false
    })
    if (groups.size === 0) return
    changed = true
    const added = [...groups].map(([folder, specifiers]) => {
      const source = j.stringLiteral(`${match[1]}/${folder}`)
      const node: any =
        path.node.type === 'ImportDeclaration'
          ? j.importDeclaration(specifiers, source)
          : j.exportNamedDeclaration(null, specifiers, source)
      node.importKind = path.node.importKind
      node.exportKind = path.node.exportKind
      return node
    })
    path.node.specifiers = kept
    path.insertAfter(...added)
    if (kept.length === 0) removeStatement(path)
  }

  findCerberusImports().forEach((p: ASTPath<any>) => {
    moveDeepPath(p.node)
    splitMovedNames(p)
  })
  root
    .find(j.ExportNamedDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source?.value))
    .forEach((p: ASTPath<any>) => {
      moveDeepPath(p.node)
      splitMovedNames(p)
    })
  root
    .find(j.ExportAllDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))
    .forEach((p: ASTPath<any>) => moveDeepPath(p.node))

  // The deep path pass above can add and remove imports
  const cerberusImports = findCerberusImports()

  // The v2 namespaces the file already imports, by imported name
  const namespaces = new Map<string, NamespaceImport>()
  cerberusImports.forEach((p: ASTPath<any>) => {
    for (const s of p.node.specifiers ?? []) {
      if (s.type !== 'ImportSpecifier') continue
      const imported = nameOf(s.imported)
      if (table.has(imported) || namespaces.has(imported)) continue
      namespaces.set(imported, {
        local: s.local.name,
        typeOnly: p.node.importKind === 'type' || s.importKind === 'type',
        specifier: s,
        declarationTypeOnly: p.node.importKind === 'type',
      })
    }
  })

  /**
   * The local name to reach namespace `ns` by, or `null` when the name is
   * taken by something else. `create` adds the import when it's missing.
   */
  const useNamespace = (
    ns: string,
    typeOnly: boolean,
    create: (specifier: any) => void,
  ): string | null => {
    const existing = namespaces.get(ns)
    if (existing) {
      if (!typeOnly && existing.typeOnly) {
        if (existing.declarationTypeOnly) return null
        existing.specifier.importKind = 'value'
        existing.typeOnly = false
      }
      return existing.local
    }
    // A local component of the same name: import it under an alias
    const local = bindings.has(ns) ? aliasFor(ns) : ns
    if (bindings.has(local)) return null
    const specifier = j.importSpecifier(j.identifier(ns), j.identifier(local))
    if (typeOnly) (specifier as any).importKind = 'type'
    create(specifier)
    namespaces.set(ns, {
      local,
      typeOnly,
      specifier,
      declarationTypeOnly: false,
    })
    bindings.add(local)
    return local
  }

  /** Where a renamed member of `owner` now lives, or a flag. */
  const memberPath = (owner: string, member: string) => {
    const renamed = members[owner]?.[member]
    if (renamed === undefined) return { parts: [member] }
    if (typeof renamed === 'string') {
      return { parts: renamed ? [renamed] : [] }
    }
    return { parts: [member], flag: renamed }
  }

  /** The member access around a reference: `X.Member`, if any. */
  const accessOf = (ref: Reference) => {
    const parent = ref.path.parent
    const node = parent?.node
    const isAccess =
      (ref.context === 'expression' &&
        (node?.type === 'MemberExpression' ||
          node?.type === 'OptionalMemberExpression') &&
        ref.path.name === 'object' &&
        !node.computed) ||
      (ref.context === 'jsx' &&
        node?.type === 'JSXMemberExpression' &&
        ref.path.name === 'object') ||
      (ref.context === 'type' &&
        node?.type === 'TSQualifiedName' &&
        ref.path.name === 'left')
    if (!isAccess) return null
    const property = node.property ?? node.right
    return { path: parent as ASTPath<any>, member: nameOf(property) }
  }

  /** Rewrite `owner.Member` accesses on a reference by `members[owner]`. */
  const renameMembers = (ref: Reference, owner: string, prefix: string[]) => {
    const access = accessOf(ref)
    if (!access) {
      replaceReference(j, ref, prefix)
      return
    }
    const { parts, flag } = memberPath(owner, access.member)
    // The opening tag carries the flag: a closing tag would report it twice
    if (flag && !inClosingTag(access.path)) {
      context.flag(lineOf(access.path.node), flag.rule, flag.message, flag.url)
    }
    access.path.replace(
      dotted(j, [...prefix, ...parts], ref.context as 'expression'),
    )
  }

  /** `export const X = NS.Part` lines to add after each export, in order. */
  const pendingAliases = new Map<ASTPath<any>, any[]>()

  /** `export { X }` of a renamed import: keep the export's name. */
  const exportAlias = (ref: Reference, value: string[]) => {
    const specifier = ref.path.parent
    const declaration = specifier.parent
    const exported = nameOf(specifier.node.exported)
    if (value.length === 1) {
      specifier.replace(
        j.exportSpecifier.from({
          local: j.identifier(value[0]),
          exported: j.identifier(exported),
        }),
      )
      return
    }
    specifier.prune()
    const aliases = pendingAliases.get(declaration) ?? []
    aliases.push(aliasDeclaration(exported, value))
    pendingAliases.set(declaration, aliases)
  }

  const aliasDeclaration = (name: string, value: string[]) =>
    j.exportNamedDeclaration(
      j.variableDeclaration('const', [
        j.variableDeclarator(
          j.identifier(name),
          dotted(j, value, 'expression'),
        ),
      ]),
    )

  /** Add the pending aliases and drop exports left with no specifiers. */
  const flushAliases = () => {
    for (const [declaration, aliases] of pendingAliases) {
      declaration.insertAfter(...aliases)
      if (declaration.node.specifiers.length === 0) removeStatement(declaration)
    }
    pendingAliases.clear()
  }

  /** Whether `ns` reaches the module binding from every reference. */
  const unshadowed = (refs: Reference[], ns: string) =>
    refs.every(
      (ref) =>
        ref.context === 'export' ||
        resolvesToModule(ref.path, ns, ref.context === 'type'),
    )

  /**
   * `aliased`: the namespace's alias (`CerberusTable`) was tried and is
   * taken too.
   */
  const clash = (
    line: number,
    rule: 'namespace-clash' | 'rename-clash',
    from: string,
    to: string,
    aliased = false,
  ) => {
    const name = to.split('.')[0]
    const taken = aliased
      ? `${name} and ${aliasFor(name)} are already names`
      : `${name} is already a name`
    context.flag(
      line,
      rule,
      `${from} is ${to} in v2, but ${taken} in this file. Rename one and update the import.`,
      CLASH_URL,
    )
  }

  // Named imports
  cerberusImports.forEach((declaration: ASTPath<any>) => {
    const decl = declaration.node
    const next: any[] = []
    for (const s of decl.specifiers ?? []) {
      const imported = s.type === 'ImportSpecifier' ? nameOf(s.imported) : ''
      const target = table.get(imported)
      if (!target) {
        next.push(s)
        continue
      }
      const line = lineOf(s)
      const local: string = s.local.name
      const typeOnly = decl.importKind === 'type' || s.importKind === 'type'

      if (target.kind === 'flag') {
        context.flag(line, target.rule, target.message, target.url)
        next.push(s)
        continue
      }

      if (target.kind === 'rename') {
        if (local === imported) {
          if (bindings.has(target.name)) {
            clash(line, 'rename-clash', imported, target.name)
            next.push(s)
            continue
          }
          for (const ref of findReferences(j, root, local)) {
            if (ref.context === 'export') exportAlias(ref, [target.name])
            else ref.path.node.name = target.name
          }
          s.local = j.identifier(target.name)
          bindings.add(target.name)
        }
        s.imported = j.identifier(target.name)
        context.edit(line, imported, target.name)
        changed = true
        next.push(s)
        continue
      }

      const ns = target.namespace
      const to = target.kind === 'member' ? `${ns}.${target.member}` : ns
      let refs = findReferences(j, root, local)
      if (target.kind === 'member' && target.asChild) {
        // Values keep the v1 import, flagged where they are used
        const kept = refs.filter((ref) => !asChildUse(ref, ref.path))
        for (const ref of kept) {
          context.flag(
            lineOf(ref.path.node),
            'menu-trigger-value',
            asChildFlag(imported, to),
            MENU_URL,
          )
        }
        if (kept.length) next.push(s)
        refs = refs.filter((ref) => asChildUse(ref, ref.path))
        if (refs.length === 0) continue
      }
      const nsLocal = useNamespace(ns, typeOnly, (specifier) => {
        // `import type { type X }` doesn't parse
        if (decl.importKind === 'type') specifier.importKind = 'value'
        next.push(specifier)
      })
      if (nsLocal === null || !unshadowed(refs, nsLocal)) {
        clash(
          line,
          'namespace-clash',
          imported,
          to,
          nsLocal === null && !namespaces.has(ns),
        )
        if (!next.includes(s)) next.push(s)
        continue
      }
      for (const ref of refs) {
        const value =
          target.kind === 'member' ? [nsLocal, target.member] : [nsLocal]
        if (target.kind === 'member' && target.asChild) {
          forceAsChild(j, ref.path)
        }
        if (ref.context === 'export') exportAlias(ref, value)
        else if (target.kind === 'member') replaceReference(j, ref, value)
        else renameMembers(ref, imported, [nsLocal])
      }
      context.edit(line, imported, to)
      changed = true
    }
    decl.specifiers = next
    if (next.length === 0) removeStatement(declaration)
  })
  flushAliases()

  // Renamed members of namespaces that kept their name: `Slider.Provider`
  for (const [imported, ns] of namespaces) {
    if (!members[imported]) continue
    for (const ref of findReferences(j, root, ns.local)) {
      const access = accessOf(ref)
      if (!access || members[imported][access.member] === undefined) continue
      const { parts, flag } = memberPath(imported, access.member)
      if (flag) {
        if (inClosingTag(access.path)) continue
        context.flag(
          lineOf(access.path.node),
          flag.rule,
          flag.message,
          flag.url,
        )
        continue
      }
      context.edit(
        lineOf(access.path.node),
        `${imported}.${access.member}`,
        `${imported}.${parts.join('.')}`,
      )
      access.path.replace(
        dotted(j, [ns.local, ...parts], ref.context as 'expression'),
      )
      changed = true
    }
  }

  // Namespace imports: `C.Thead` → `C.Table.Header`
  cerberusImports.forEach((declaration: ASTPath<any>) => {
    for (const s of declaration.node.specifiers ?? []) {
      if (s.type !== 'ImportNamespaceSpecifier') continue
      const local: string = s.local.name
      for (const ref of findReferences(j, root, local)) {
        if (rewriteQualified(ref, local)) changed = true
      }
    }
  })

  function rewriteQualified(ref: Reference, local: string): boolean {
    const access = accessOf(ref)
    if (!access) return false
    const name = access.member
    const target = table.get(name)
    const line = lineOf(access.path.node)
    // `C.Slider.Provider` keeps `Slider` and renames the member
    const inner: Reference = { path: access.path, context: ref.context }
    if (!target) {
      const next = members[name] ? accessOf(inner) : null
      if (!next || members[name][next.member] === undefined) return false
      const { parts, flag } = memberPath(name, next.member)
      if (flag) {
        if (!inClosingTag(next.path)) {
          context.flag(line, flag.rule, flag.message, flag.url)
        }
        return false
      }
      context.edit(line, `${name}.${next.member}`, `${name}.${parts.join('.')}`)
      next.path.replace(
        dotted(j, [local, name, ...parts], ref.context as 'expression'),
      )
      return true
    }
    switch (target.kind) {
      case 'flag':
        if (!inClosingTag(access.path)) {
          context.flag(line, target.rule, target.message, target.url)
        }
        return false
      case 'rename':
        context.edit(line, name, target.name)
        access.path.replace(
          dotted(j, [local, target.name], ref.context as 'expression'),
        )
        return true
      case 'member':
        if (target.asChild && !asChildUse(ref, access.path)) {
          context.flag(
            line,
            'menu-trigger-value',
            asChildFlag(name, `${target.namespace}.${target.member}`),
            MENU_URL,
          )
          return false
        }
        if (target.asChild) forceAsChild(j, access.path)
        context.edit(line, name, `${target.namespace}.${target.member}`)
        access.path.replace(
          dotted(
            j,
            [local, target.namespace, target.member],
            ref.context as 'expression',
          ),
        )
        return true
      case 'parts':
        context.edit(line, name, target.namespace)
        renameMembers(inner, name, [local, target.namespace])
        return true
    }
  }

  // Re-exports: `export { Thead } from '@cerberus-design/react'`
  root
    .find(j.ExportNamedDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source?.value))
    .forEach((declaration: ASTPath<any>) => {
      const decl = declaration.node
      const aliases: any[] = []
      const next: any[] = []
      pendingAliases.set(declaration, aliases)
      for (const s of decl.specifiers ?? []) {
        const local = nameOf(s.local)
        const exported = nameOf(s.exported)
        const target = table.get(local)
        const line = lineOf(s)
        if (!target) {
          next.push(s)
        } else if (target.kind === 'flag') {
          context.flag(line, target.rule, target.message, target.url)
          next.push(s)
        } else if (target.kind === 'member' && target.asChild) {
          context.flag(
            line,
            'menu-trigger-value',
            asChildFlag(local, `${target.namespace}.${target.member}`),
            MENU_URL,
          )
          next.push(s)
        } else if (target.kind === 'rename') {
          next.push(
            j.exportSpecifier.from({
              local: j.identifier(target.name),
              exported: j.identifier(exported),
            }),
          )
          context.edit(line, local, target.name)
          changed = true
        } else {
          const typeOnly = decl.exportKind === 'type'
          const nsLocal = useNamespace(target.namespace, typeOnly, (spec) =>
            addImport(spec, decl.source.value),
          )
          const to =
            target.kind === 'member'
              ? `${target.namespace}.${target.member}`
              : target.namespace
          if (nsLocal === null) {
            clash(
              line,
              'namespace-clash',
              local,
              to,
              !namespaces.has(target.namespace),
            )
            next.push(s)
            continue
          }
          const value =
            target.kind === 'member' ? [nsLocal, target.member] : [nsLocal]
          aliases.push(aliasDeclaration(exported, value))
          context.edit(line, local, to)
          changed = true
        }
      }
      decl.specifiers = next
    })
  flushAliases()

  /** Add a specifier to an import of `source`, or a new import after the last. */
  function addImport(specifier: any, source: string) {
    const existing = root
      .find(j.ImportDeclaration, { source: { value: source } })
      .filter((p: ASTPath<any>) => p.node.importKind !== 'type')
    if (existing.length) {
      existing.get().node.specifiers.push(specifier)
      return
    }
    const declaration = j.importDeclaration(
      [specifier],
      j.stringLiteral(source),
    )
    const body = program.get('body')
    const lastImport = (body.value as any[]).findLastIndex(
      (node) => node.type === 'ImportDeclaration',
    )
    body.insertAt(lastImport + 1, declaration)
  }

  return changed
}

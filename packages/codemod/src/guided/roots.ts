/**
 * Parts outside their root (guide §6): `<Field.HelperText>` with no `<Field>`
 * around it type-checks, and throws when it renders. This follows each part up
 * to a root, through the parent components in other files.
 *
 * It says `crash` only when a page reaches the part and nothing on the way can
 * be the root. When it can't follow a step, it says `look`. A wrong `crash`
 * costs a person's trust, so every step it doesn't know is a `look`.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { importsCerberus } from '../preflight'
import type { RunResult } from '../run'
import { isCerberusSource } from '../transforms/cerberus-imports'
import { pathAliases } from './alias'
import { ROOT_FAMILIES, ROOT_PARTS } from './root-parts'
import { Source, attributeOf, nameOf, splice } from './source'

export interface RootSpot {
  /** Relative to the working directory. */
  file: string
  line: number
  /** As v2 names it: `Field.HelperText`. */
  part: string
  /** What it needs around it: `Field`, `Dialog.Root`. */
  root: string
  /** `crash`: a page renders it without the root. `look`: can't tell. */
  verdict: 'crash' | 'look'
  /** v1 threw here too. Only for a `crash`. */
  v1: boolean
  /** Where it renders without a root: `app/page.tsx:12`. */
  from: string[]
  /** Why, in a sentence. */
  why: string
}

/** The group of `look` spots in the list to look at. */
export const ROOT_LOOKS = {
  title: 'Parts that may need a root',
  text: 'v1 rendered these on their own. v2 throws unless their root is around them, and the codemod can’t see what renders them. Check that each one is inside its root.',
}

type Id =
  /** A Cerberus component: `Field.Root`. */
  | { cerberus: string }
  /** One of the app's own. */
  | { file: string; name: string }
  /** From another package. */
  | { from: string }
  | null

interface Usage {
  module: Module
  parents: any[]
  node: any
}

interface Module {
  file: string
  source: Source
  imports: Map<string, { from: string; name: string }>
  exports: Map<string, { from?: string; name: string }>
  stars: string[]
  /** What each name is: a function, a class or an initializer. */
  declared: Map<string, any>
}

type Outcome = (
  | { kind: 'ok' }
  /** Followed already from here: what that found counts. */
  | { kind: 'seen' }
  | { kind: 'look'; why: string; at?: string }
  /** It got out of the component with no root around it. */
  | { kind: 'out'; name: string; node: any; unsure?: string }
  | { kind: 'crash'; at: string }
) & {
  /** It's inside another part of its family, which is reported instead. */
  inPart?: boolean
}

const FUNCTION =
  /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ClassDeclaration|ClassExpression)$/
const TRANSPARENT_HOC =
  /^(?:React\.)?(?:memo|forwardRef|useCallback|useMemo)$|^observer$/
/** Calls whose result renders what they're given. */
const TRANSPARENT_CALL =
  /(?:\.|^)(?:map|flatMap|filter|concat|slice|reverse|toArray|createPortal|cloneElement)$/
const ASKS =
  /^(?:Boolean|(?:React\.)?isValidElement|Array\.isArray|Children\.count|console\.\w+)$/
const HOOK_DEPS = /^(?:React\.)?use(?:Memo|Callback|Effect|LayoutEffect)$/
const FRAGMENT =
  /^(?:React\.)?(?:Fragment|Suspense|StrictMode|Activity|Profiler)$/
/** Their route elements render inside others, somewhere else. */
const ROUTER = /^(?:react-router|@tanstack\/|wouter)/
/** Ark's own roots don't style Cerberus's parts either: those throw too. */
const NEVER_HOLDS =
  /^(?:react|react-dom|next|@ark-ui\/react|@carbon\/icons-react)$/
const EXTENSIONS = ['', '.tsx', '.ts', '.jsx', '.js', '.mts', '.mjs']
const NOT_APP =
  /\.(?:test|spec|stories|story|cy)\.|(?:^|\/)(?:__tests__|__mocks__|\.storybook)\//
const APP_ENTRY =
  /^(?:page|layout|template|loading|error|global-error|not-found|default)\.[cm]?[jt]sx?$/
const MAX_DEPTH = 40

const breathe = () => new Promise<void>((resolve) => setImmediate(resolve))
const readable = (file: string) => existsSync(file) && statSync(file).isFile()
const isComponentName = (name: string) =>
  /^[A-Z]/.test(name) || name === 'default'

export interface RootSearchOptions {
  cwd: string
  /** Absolute paths. */
  files: string[]
  /** The code a dry run would write, by absolute path. */
  written?: ReadonlyMap<string, string>
}

/** Every part whose root is missing, or can't be found. */
export async function searchRoots(
  options: RootSearchOptions,
): Promise<RootSpot[]> {
  const search = new RootSearch(options)
  await search.load()
  return search.spots()
}

class RootSearch {
  private readonly cwd: string
  private readonly modules = new Map<string, Module | null>()
  private readonly resolved = new Map<string, string | null>()
  private readonly packages = new Map<string, boolean>()
  /** Where each app component is rendered, by `key`. */
  private readonly uses = new Map<string, Usage[]>()
  /** The property names a component is stored under: `{ Page: Foo }`. */
  private readonly stored = new Map<string, Set<string>>()
  /** Components passed on in a way it doesn't follow. */
  private readonly passed = new Set<string>()
  /** `const Card = memo(Base)`: Base renders where Card does. */
  private readonly wrapped = new Map<
    string,
    Array<{ to: { file: string; name: string }; unsure: boolean }>
  >()
  private readonly holds = new Map<string, boolean>()
  private readonly slots = new Map<string, boolean | null>()
  private readonly storedUses = new Map<string, Usage[]>()
  private readonly parts: Array<Usage & { part: string }> = []
  private readonly aliases: Array<[pattern: string, targets: string[]]>
  private readonly base: string
  /** Whether a plain `components/x` can be one of the app's files. */
  private readonly baseUrl: boolean

  constructor(private readonly options: RootSearchOptions) {
    this.cwd = options.cwd
    const { base, baseUrl, paths } = pathAliases(options.cwd)
    this.base = base
    this.baseUrl = baseUrl
    this.aliases = Object.entries(paths)
  }

  // --- Reading the app ------------------------------------------------------

  async load(): Promise<void> {
    const files = this.options.files.filter(
      (file) =>
        /\.[cm]?[jt]sx?$/.test(file) && !NOT_APP.test(this.relative(file)),
    )
    if (!files.some((file) => importsCerberus(this.read(file)))) return
    let since = Date.now()
    for (const file of files) {
      this.module(file)
      if (Date.now() - since > 30) {
        await breathe()
        since = Date.now()
      }
    }
    for (const module of [...this.modules.values()]) {
      if (!module) continue
      this.index(module)
      if (Date.now() - since > 30) {
        await breathe()
        since = Date.now()
      }
    }
  }

  private read(file: string): string {
    return this.options.written?.get(file) ?? readFileSync(file, 'utf8')
  }

  private relative = (file: string) =>
    path.relative(this.cwd, file).split(path.sep).join('/')

  private at(module: Module, node: any): string {
    return `${this.relative(module.file)}:${node?.loc?.start.line ?? 1}`
  }

  private module(file: string): Module | null {
    const known = this.modules.get(file)
    if (known !== undefined) return known
    let module: Module | null = null
    try {
      module = this.parse(file)
    } catch {
      // The transforms report a file that doesn't parse
    }
    this.modules.set(file, module)
    return module
  }

  private parse(file: string): Module {
    const source = new Source(this.read(file), file)
    const module: Module = {
      file,
      source,
      imports: new Map(),
      exports: new Map(),
      stars: [],
      declared: new Map(),
    }
    const { imports, exports, declared } = module
    const declare = (name: string, node: any) => {
      if (!declared.has(name)) declared.set(name, node)
    }
    for (const { node } of source.nodes) {
      switch (node.type) {
        case 'ImportDeclaration':
          for (const s of node.specifiers) {
            imports.set(s.local.name, {
              from: node.source.value,
              name:
                s.type === 'ImportDefaultSpecifier'
                  ? 'default'
                  : s.type === 'ImportNamespaceSpecifier'
                    ? '*'
                    : (s.imported.name ?? s.imported.value),
            })
          }
          break
        case 'ExportAllDeclaration':
          module.stars.push(node.source.value)
          break
        case 'ExportNamedDeclaration':
          for (const s of node.specifiers ?? []) {
            exports.set(s.exported.name ?? s.exported.value, {
              from: node.source?.value,
              name: s.local?.name ?? s.local?.value ?? '*',
            })
          }
          for (const d of [
            node.declaration,
            ...(node.declaration?.declarations ?? []),
          ]) {
            if (d?.id?.name) exports.set(d.id.name, { name: d.id.name })
          }
          break
        case 'ExportDefaultDeclaration': {
          const d = node.declaration
          const name = d.type === 'Identifier' ? d.name : d.id?.name
          exports.set('default', { name: name ?? 'default' })
          if (!name) declare('default', d)
          break
        }
        case 'FunctionDeclaration':
        case 'ClassDeclaration':
          if (node.id) declare(node.id.name, node)
          break
        case 'VariableDeclarator':
          if (node.id.name && node.init) declare(node.id.name, node.init)
          break
      }
    }
    return module
  }

  /** The file an import names, or null for a package. */
  private resolve(from: string, specifier: string): string | null {
    const relative = specifier.startsWith('.')
    const key = `${relative ? path.dirname(from) : ''}|${specifier}`
    const known = this.resolved.get(key)
    if (known !== undefined) return known
    const find = (target: string) => {
      const written = target.replace(/\.[cm]?js$/, '')
      for (const start of new Set([target, written])) {
        for (const extension of EXTENSIONS) {
          if (readable(start + extension)) return start + extension
        }
        for (const extension of EXTENSIONS.slice(1)) {
          const index = path.join(start, `index${extension}`)
          if (readable(index)) return index
        }
      }
      return null
    }
    let file: string | null = null
    if (relative) file = find(path.resolve(path.dirname(from), specifier))
    else {
      for (const [pattern, targets] of this.aliases) {
        const [before, after] = pattern.split('*')
        if (
          after === undefined
            ? specifier !== pattern
            : !specifier.startsWith(before) || !specifier.endsWith(after)
        ) {
          continue
        }
        const star = specifier.slice(
          before.length,
          specifier.length - (after?.length ?? 0),
        )
        for (const target of targets) {
          file ??= find(path.resolve(this.base, target.split('*').join(star)))
        }
        if (file) break
      }
      if (!file && this.baseUrl) {
        file = find(path.resolve(this.base, specifier))
      }
    }
    if (file && /[\\/]node_modules[\\/]/.test(file)) file = null
    this.resolved.set(key, file)
    return file
  }

  // --- What a name is -------------------------------------------------------

  private exported(file: string, name: string, seen = new Set<string>()): Id {
    const key = `${file}#${name}`
    if (seen.has(key)) return null
    seen.add(key)
    const module = this.module(file)
    if (!module) return null
    const own = module.exports.get(name)
    if (own?.from !== undefined) {
      return this.imported(file, own.from, own.name, seen)
    }
    if (own) return this.named(module, own.name, seen)
    for (const from of module.stars) {
      const found = this.imported(file, from, name, seen)
      if (found && 'file' in found) return found
    }
    return null
  }

  private imported(
    file: string,
    from: string,
    name: string,
    seen: Set<string>,
  ): Id {
    if (isCerberusSource(from)) return { cerberus: name }
    const target = this.resolve(file, from)
    if (!target || /(?:^|\/)styled-system\//.test(from)) return { from }
    return name === '*' ? null : this.exported(target, name, seen)
  }

  private named(module: Module, name: string, seen = new Set<string>()): Id {
    const found = module.imports.get(name)
    if (found) return this.imported(module.file, found.from, found.name, seen)
    const node = module.declared.get(name)
    if (!node) return null
    if (node.type === 'Identifier' && node.name !== name) {
      return this.named(module, node.name, seen)
    }
    if (node.type === 'MemberExpression') {
      const id = this.reference(module, node)
      if (id && 'cerberus' in id) return id
    }
    if (
      node.type === 'CallExpression' &&
      /^(?:React\.)?lazy$|^dynamic$/.test(module.source.of(node.callee))
    ) {
      const code = module.source.of(node)
      const from = /import\(\s*['"]([^'"]+)['"]/.exec(code)?.[1]
      const part = /\.then\([^]*?(?:\.|default:\s*\w+\.)(\w+)/.exec(code)?.[1]
      const target = from && this.resolve(module.file, from)
      return target ? this.exported(target, part ?? 'default', seen) : null
    }
    return { file: module.file, name }
  }

  /** `Field.Root` as an expression or an element's name. */
  private reference(module: Module, node: any): Id {
    const names: string[] = []
    let at = node
    while (
      at?.type === 'MemberExpression' ||
      at?.type === 'JSXMemberExpression'
    ) {
      if (at.computed) return null
      names.unshift(at.property.name)
      at = at.object
    }
    if (!at?.name) return null
    const id = this.named(module, at.name)
    if (!names.length || !id) return id
    if ('cerberus' in id) {
      const all = id.cerberus === '*' ? names : [id.cerberus, ...names]
      return { cerberus: all.join('.') }
    }
    // A member of the app's own object: which one isn't known
    return 'from' in id ? id : null
  }

  private element(module: Module, node: any): Id | 'host' {
    const { name } = node.openingElement
    return name.type === 'JSXIdentifier' && /^[a-z]/.test(name.name)
      ? 'host'
      : this.reference(module, name)
  }

  /** Whether a package could hold a Cerberus root: it depends on Cerberus. */
  private packageHolds(from: string): boolean {
    if (/(?:^|\/)styled-system(?:\/|$)/.test(from)) return false
    const name = from
      .split('/')
      .slice(0, from.startsWith('@') ? 2 : 1)
      .join('/')
    const known = this.packages.get(name)
    if (known !== undefined) return known
    // Not installed, or an alias it couldn't resolve: it could
    let holds = true
    if (NEVER_HOLDS.test(name)) holds = false
    else if (ROUTER.test(name)) holds = true
    else {
      for (let dir = this.cwd; ; dir = path.dirname(dir)) {
        const file = path.join(dir, 'node_modules', name, 'package.json')
        if (existsSync(file)) {
          try {
            const pkg = JSON.parse(readFileSync(file, 'utf8'))
            holds = /cerberus/.test(
              JSON.stringify([
                pkg.name,
                pkg.dependencies,
                pkg.peerDependencies,
                pkg.devDependencies,
              ]),
            )
          } catch {
            // Unreadable: it could
          }
          break
        }
        if (path.dirname(dir) === dir) break
      }
    }
    this.packages.set(name, holds)
    return holds
  }

  // --- Who renders what -----------------------------------------------------

  private key = (id: { file: string; name: string }) => `${id.file}#${id.name}`

  private index(module: Module): void {
    for (const { node, parents } of module.source.nodes) {
      if (node.type === 'JSXElement') {
        const id = this.element(module, node)
        if (id === 'host' || !id) continue
        const usage = { module, node, parents }
        if ('file' in id) {
          const key = this.key(id)
          const list = this.uses.get(key)
          if (list) list.push(usage)
          else this.uses.set(key, [usage])
        } else if ('cerberus' in id && ROOT_PARTS.has(id.cerberus)) {
          this.parts.push({ ...usage, part: id.cerberus })
        }
      } else if (node.type === 'Identifier' && isComponentName(node.name)) {
        this.indexValue(module, node, parents)
      }
    }
  }

  /** A component used as a value: `{ Page: Foo }`, `memo(Foo)`. */
  private indexValue(module: Module, node: any, parents: any[]): void {
    const parent = parents.at(-1)
    if (
      !parent ||
      /^(?:Import|Export|TS)/.test(parent.type) ||
      parents.some((p) => p.type.startsWith('TSType')) ||
      parent.id === node ||
      parent.params?.includes(node) ||
      // `Foo.displayName = …`, `x.Foo`
      parent.type === 'MemberExpression' ||
      (parent.type === 'AssignmentExpression' && parent.left === node) ||
      /Pattern$/.test(parent.type)
    ) {
      return
    }
    const property = /^(?:Object)?Property$/.test(parent.type)
    if (
      property &&
      (parents.at(-2)?.type === 'ObjectPattern' || parent.value !== node)
    ) {
      return
    }
    const id = this.named(module, node.name)
    if (!id || !('file' in id)) return
    const key = this.key(id)
    const store = (name: string) => {
      const names = this.stored.get(key) ?? new Set()
      this.stored.set(key, names.add(name))
    }
    if (property && !parent.computed && parent.key.name) {
      return store(parent.key.name)
    }
    if (
      parent.type === 'JSXExpressionContainer' &&
      parents.at(-2)?.type === 'JSXAttribute'
    ) {
      return store(parents.at(-2).name.name)
    }
    if (parent.type === 'VariableDeclarator') return
    if (parent.type === 'CallExpression' && parent.arguments.includes(node)) {
      const outer = parents.findLast((p) => !/^CallExpression$/.test(p.type))
      const name =
        outer?.type === 'VariableDeclarator'
          ? outer.id.name
          : outer?.type === 'ExportDefaultDeclaration'
            ? 'default'
            : undefined
      if (name) {
        const calls = parents.filter(
          (p) => p.type === 'CallExpression' && p.start >= outer.start,
        )
        const list = this.wrapped.get(key) ?? []
        list.push({
          to: { file: module.file, name },
          unsure: !calls.every((p) =>
            TRANSPARENT_HOC.test(module.source.of(p.callee)),
          ),
        })
        this.wrapped.set(key, list)
        return
      }
    }
    this.passed.add(key)
  }

  /** `<page.Content />`, or `const { Content: C } = page` and `<C />`. */
  private rendersOf(property: string): Usage[] {
    const known = this.storedUses.get(property)
    if (known) return known
    const found: Usage[] = []
    for (const module of this.modules.values()) {
      if (!module?.source.text.includes(property)) continue
      const names = new Set<string>()
      for (const { node, parents } of module.source.nodes) {
        if (
          node.type === 'VariableDeclarator' &&
          node.id.name &&
          /MemberExpression$/.test(node.init?.type ?? '') &&
          node.init.property.name === property
        ) {
          names.add(node.id.name)
        } else if (
          /^(?:Object)?Property$/.test(node.type) &&
          parents.at(-1)?.type === 'ObjectPattern' &&
          node.key.name === property
        ) {
          const value = node.value.left ?? node.value
          if (value.name) names.add(value.name)
        }
      }
      for (const { node, parents } of module.source.nodes) {
        if (node.type !== 'JSXElement') continue
        const name = nameOf(node.openingElement.name)
        if (
          names.has(name) ||
          (name.endsWith(`.${property}`) &&
            !module.imports.has(name.split('.')[0]))
        ) {
          found.push({ module, node, parents })
        }
      }
    }
    this.storedUses.set(property, found)
    return found
  }

  // --- Roots ----------------------------------------------------------------

  private isRoot = (id: Id, family: string) =>
    Boolean(id && 'cerberus' in id) &&
    ROOT_FAMILIES[family].roots.includes((id as { cerberus: string }).cerberus)

  /** Whether code between two positions names something that could be a root. */
  private mentionsRoot(
    module: Module,
    from: number,
    to: number,
    family: string,
  ): boolean {
    return module.source.nodes.some(({ node, parents }) => {
      if (!(node.start >= from && node.end <= to)) return false
      let id: Id | 'host'
      if (node.type === 'JSXElement') {
        id = this.element(module, node)
        if (id === null) return !this.isPlain(module, node)
      } else if (node.type === 'MemberExpression') {
        id = this.reference(module, node)
      } else if (
        node.type === 'Identifier' &&
        parents.at(-1)?.type !== 'MemberExpression' &&
        isComponentName(node.name)
      ) {
        id = this.named(module, node.name)
      } else return false
      if (!id || id === 'host') return false
      if ('cerberus' in id) return this.isRoot(id, family)
      return 'file' in id
        ? this.canHold(id, family)
        : node.type === 'JSXElement' && this.packageHolds(id.from)
    })
  }

  /** `<Fragment>` and `<SomeContext.Provider>` never hold a root. */
  private isPlain(module: Module, element: any): boolean {
    const name = nameOf(element.openingElement.name)
    if (FRAGMENT.test(name)) return true
    if (!name.endsWith('.Provider')) return false
    const [object] = name.split('.')
    const id = this.named(module, object)
    if (!id) return false
    if ('from' in id) return true
    if (!('file' in id)) return false
    const node = this.module(id.file)?.declared.get(id.name)
    return (
      node?.type === 'CallExpression' &&
      /createContext$/.test(
        (this.module(id.file) as Module).source.of(node.callee),
      )
    )
  }

  /** Whether a component's own code, or one it renders, could be the root. */
  private canHold(id: { file: string; name: string }, family: string): boolean {
    const key = `${this.key(id)}|${family}`
    const known = this.holds.get(key)
    if (known !== undefined) return known
    this.holds.set(key, false)
    const module = this.module(id.file)
    const node = module?.declared.get(id.name)
    const holds =
      !module ||
      !node ||
      this.mentionsRoot(module, node.start, node.end, family)
    this.holds.set(key, holds)
    return holds
  }

  /**
   * Whether an element is a root for what's in it (`chain[i + 1]` on). Null:
   * it could be.
   */
  private around(
    module: Module,
    chain: any[],
    i: number,
    family: string,
    depth: number,
  ): boolean | null {
    const element = chain[i]
    const id = this.element(module, element)
    if (id === 'host') return false
    const inOpening = chain[i + 1]?.type === 'JSXOpeningElement'
    const attribute = inOpening
      ? chain.slice(i + 2).find((n) => n.type === 'JSXAttribute')
      : undefined
    const slot: string = attribute?.name.name ?? 'children'
    if (this.isRoot(id, family)) return true
    if (id && 'cerberus' in id) return false
    if (!id) return this.isPlain(module, element) ? false : null
    // `<Layout as={Field}>`: the root could come in as a prop
    const { openingElement } = element
    if (
      openingElement.attributes.some(
        (a: any) =>
          /^(?:Identifier|MemberExpression)$/.test(a.value?.expression?.type) &&
          this.mentionsRoot(module, a.value.start, a.value.end, family),
      )
    ) {
      return null
    }
    if ('from' in id) return this.packageHolds(id.from) ? null : false
    return this.canHold(id, family)
      ? this.slot(id, slot, family, depth + 1)
      : false
  }

  /** Whether a component puts a root around one of its props. */
  private slot(
    id: { file: string; name: string },
    slot: string,
    family: string,
    depth: number,
  ): boolean | null {
    const key = `${this.key(id)}|${slot}|${family}`
    const known = this.slots.get(key)
    if (known !== undefined) return known
    this.slots.set(key, null)
    if (depth > MAX_DEPTH) return null
    const module = this.module(id.file)
    const body = module?.declared.get(id.name)
    if (!module || !body) return null
    // `styled(Table.Root)`, `memo(Table)`
    if (body.type === 'CallExpression' && body.arguments[0]) {
      const [first] = body.arguments
      if (/^(?:Identifier|MemberExpression)$/.test(first.type)) {
        const inner = this.reference(module, first)
        const result = this.isRoot(inner, family)
          ? true
          : inner && 'file' in inner
            ? this.slot(inner, slot, family, depth + 1)
            : null
        this.slots.set(key, result)
        return result
      }
    }
    const inside = module.source.nodes.filter(
      ({ node }) => node.start >= body.start && node.end <= body.end,
    )
    const ownParam = inside.some(
      ({ node, parents }) =>
        node.type === 'Identifier' &&
        node.name === slot &&
        parents.at(-2)?.type === 'ObjectPattern',
    )
    const outcomes: Outcome[] = []
    for (const { node, parents } of inside) {
      const parent = parents.at(-1)
      if (node.type === 'Identifier' && node.name === slot) {
        if (/MemberExpression$/.test(parent?.type)) {
          // `props.children`, not `children.length`
          if (parent.property === node && !parent.computed) {
            outcomes.push(
              ...this.walk(module, [...parents], family, depth, new Set()),
            )
          }
        } else if (
          !/Property$|Pattern$|^TS/.test(parent?.type) &&
          !parent?.params?.includes(node)
        ) {
          outcomes.push(
            ...this.walk(module, [...parents, node], family, depth, new Set()),
          )
        }
      } else if (node.type === 'JSXSpreadAttribute' && !ownParam) {
        const element = parents.at(-2)
        const own = element?.children?.some(
          (c: any) => c.type !== 'JSXText' || c.value.trim(),
        )
        if (element && !(slot === 'children' && own)) {
          const around = this.spread(module, element, slot, family, depth)
          outcomes.push(
            ...(around === true
              ? [{ kind: 'ok' } as const]
              : around === null
                ? [{ kind: 'look', why: '' } as const]
                : this.walk(
                    module,
                    parents.slice(0, -2),
                    family,
                    depth,
                    new Set(),
                  )),
          )
        }
      }
    }
    const own = (o: Outcome) =>
      o.kind === 'out' &&
      !o.unsure &&
      (o.name === id.name || o.name === 'default')
    const result = !outcomes.length
      ? null
      : outcomes.every((o) => o.kind === 'ok')
        ? true
        : outcomes.every(own)
          ? false
          : null
    this.slots.set(key, result)
    return result
  }

  /** `<Table {...props} />`: the slot goes to this element. */
  private spread(
    module: Module,
    element: any,
    slot: string,
    family: string,
    depth: number,
  ): boolean | null {
    const id = this.element(module, element)
    if (id === 'host') return false
    if (this.isRoot(id, family)) return true
    if (!id) return null
    if ('cerberus' in id) return false
    if ('from' in id) return this.packageHolds(id.from) ? null : false
    return this.canHold(id, family)
      ? this.slot(id, slot, family, depth + 1)
      : false
  }

  // --- Following a part -----------------------------------------------------

  /**
   * From a node (the last of `chain`) out of the function it's in: through
   * JSX, callbacks and local variables, up to the component that returns it.
   */
  private walk(
    module: Module,
    chain: any[],
    family: string,
    depth: number,
    seen: Set<string>,
  ): Outcome[] {
    let unsure: string | undefined
    let inPart = false
    const settle = (outcomes: Outcome[]): Outcome[] =>
      outcomes.map((outcome) => {
        const o = inPart ? { ...outcome, inPart } : outcome
        if (!unsure) return o
        if (o.kind === 'out') return { ...o, unsure: o.unsure ?? unsure }
        return o.kind === 'crash'
          ? { kind: 'look', why: unsure, at: o.at, inPart: o.inPart }
          : o
      })
    const { source } = module
    for (let i = chain.length - 2; i >= 0; i--) {
      const node = chain[i]
      const child = chain[i + 1]
      switch (node.type) {
        case 'JSXElement': {
          const around = this.around(module, chain, i, family, depth)
          if (around === true) return [{ kind: 'ok' }]
          if (around === null) {
            unsure ??= `It's inside <${nameOf(node.openingElement.name)}>, which the codemod can't follow.`
          }
          const id = this.element(module, node)
          inPart ||=
            id !== 'host' &&
            id !== null &&
            'cerberus' in id &&
            ROOT_PARTS.get(id.cerberus)?.family === family
          continue
        }
        // Only asked about, not rendered
        case 'IfStatement':
        case 'ConditionalExpression':
          if (node.test === child) return []
          continue
        case 'LogicalExpression':
          if (node.operator === '&&' && node.left === child) return []
          continue
        case 'UnaryExpression':
        case 'BinaryExpression':
          return []
        case 'MemberExpression':
        case 'OptionalMemberExpression':
          // `rows.map(…)` goes on in the call; `rows.length` is a question
          if (node.object === child) {
            const call = chain[i - 1]
            if (!/CallExpression$/.test(call?.type)) return []
          }
          continue
        case 'CallExpression':
        case 'OptionalCallExpression': {
          if (node.callee === child) {
            if (
              child.type.endsWith('MemberExpression') &&
              !TRANSPARENT_CALL.test(source.of(child))
            ) {
              unsure ??= 'It goes through a call the codemod can’t follow.'
            }
            continue
          }
          const callee = source.of(node.callee)
          if (ASKS.test(callee)) return []
          if (HOOK_DEPS.test(callee) && node.arguments[0] !== child) return []
          if (/(?:^|\.)hydrateRoot$/.test(callee) || /\.render$/.test(callee)) {
            // `createRoot(el).render(<App />)`
            if (/createRoot|ReactDOM|root/i.test(callee)) {
              return settle([{ kind: 'crash', at: this.at(module, child) }])
            }
          }
          if (
            !TRANSPARENT_CALL.test(callee) &&
            !TRANSPARENT_HOC.test(callee) &&
            !/^(?:React\.)?Children\./.test(callee)
          ) {
            unsure ??= `It goes through ${callee.length < 40 ? `${callee}()` : 'a call'}, which the codemod can't follow.`
          }
          continue
        }
        case 'ObjectProperty':
        case 'Property':
        case 'ClassProperty':
        case 'ObjectMethod':
          unsure ??= 'It’s kept in an object, and what renders it isn’t clear.'
          continue
        case 'ClassMethod':
          if (node.key.name !== 'render') {
            unsure ??=
              'It’s in a class method, and what renders it isn’t clear.'
          }
          continue
        case 'AssignmentExpression':
          if (node.left.type !== 'Identifier') {
            unsure ??=
              'It’s assigned to an object, and what renders it isn’t clear.'
            continue
          }
          return settle(
            this.references(module, node.left.name, node, family, depth, seen),
          )
        case 'VariableDeclarator': {
          if (!node.id.name) {
            unsure ??= 'It goes through a pattern the codemod can’t follow.'
            continue
          }
          if (
            isComponentName(node.id.name) &&
            /Function|CallExpression/.test(node.init.type)
          ) {
            return settle([{ kind: 'out', name: node.id.name, node }])
          }
          return settle(
            this.references(module, node.id.name, node, family, depth, seen),
          )
        }
        case 'ExportDefaultDeclaration':
          return settle([{ kind: 'out', name: 'default', node }])
      }
      // A function expression's own name isn't what others call it
      if (/^(?:Function|Class)Declaration$/.test(node.type) && node.id) {
        const { name } = node.id
        return settle(
          isComponentName(name)
            ? [{ kind: 'out', name, node }]
            : this.references(module, name, node, family, depth, seen),
        )
      }
    }
    return settle([
      {
        kind: 'look',
        why: unsure ?? 'The codemod can’t see what renders it.',
        at: this.at(module, chain.at(-1)),
      },
    ])
  }

  /** Where a local variable or render function goes in its file. */
  private references(
    module: Module,
    name: string,
    from: any,
    family: string,
    depth: number,
    seen: Set<string>,
  ): Outcome[] {
    const key = `${module.file}@${name}@${from.start}`
    if (seen.has(key)) return [{ kind: 'seen' }]
    seen.add(key)
    // A local one: another function's `content` is another variable
    const scope = this.scopeOf(module, name, from)
    const found = module.source.nodes.filter(({ node, parents }) => {
      if (node.type !== 'Identifier' || node.name !== name) return false
      if (node.start < scope.start || node.end > scope.end) return false
      if (node.start >= from.start && node.end <= from.end) return false
      const parent = parents.at(-1)
      if (parent.id === node) return false
      if (parent.type === 'AssignmentExpression' && parent.left === node)
        return false
      if (/^(?:Object)?Property$/.test(parent.type))
        return parent.value === node
      if (/MemberExpression$/.test(parent.type)) return parent.object === node
      return !/^TS/.test(parent.type)
    })
    const outcomes = found.flatMap(({ node, parents }) =>
      parents.at(-1)?.type === 'ExportSpecifier'
        ? []
        : this.walk(module, [...parents, node], family, depth, seen),
    )
    const exported = [...module.exports.values()].some(
      (e) => !e.from && e.name === name,
    )
    if (outcomes.length && !exported) return outcomes
    return [
      ...outcomes,
      {
        kind: 'look',
        why: exported
          ? `${name} is used from other files, and the codemod can't follow it there.`
          : 'The codemod can’t see what renders it.',
        at: this.at(module, from),
      },
    ]
  }

  /** The function a variable belongs to, or the whole file. */
  private scopeOf(module: Module, name: string, from: any): any {
    const { nodes } = module.source
    const declared = nodes.filter(
      ({ node }) =>
        (node.type === 'VariableDeclarator' ||
          node.type === 'FunctionDeclaration') &&
        node.id?.name === name,
    )
    const whole = { start: 0, end: module.source.text.length }
    const scopes = declared.map(
      ({ parents }) => parents.findLast((p) => FUNCTION.test(p.type)) ?? whole,
    )
    return (
      scopes
        .filter((s) => s.start <= from.start && s.end >= from.end)
        .sort((a, b) => b.start - a.start)[0] ?? whole
    )
  }

  /** Everything that happens to a component's output, page by page. */
  private above(
    id: { file: string; name: string },
    family: string,
    depth: number,
    seen: Set<string>,
  ): Outcome[] {
    const module = this.module(id.file) as Module
    const key = this.key(id)
    if (seen.has(key)) return [{ kind: 'seen' }]
    seen.add(key)
    const node = module.declared.get(id.name)
    const here = this.at(module, node)
    if (depth > MAX_DEPTH) {
      return [{ kind: 'look', why: 'It’s too deep to follow.', at: here }]
    }
    const outcomes: Outcome[] = []
    if (module.exports.get('default')?.name === id.name) {
      outcomes.push(...this.entry(module, here, family, depth))
    }
    const follow = (usage: Usage): Outcome[] =>
      this.climb(usage, family, depth + 1, seen)
    for (const usage of this.uses.get(key) ?? [])
      outcomes.push(...follow(usage))
    for (const { to, unsure } of this.wrapped.get(key) ?? []) {
      outcomes.push(
        ...this.above(to, family, depth + 1, seen).map((o): Outcome =>
          unsure && o.kind === 'crash'
            ? {
                kind: 'look',
                why: 'It goes through a wrapper the codemod can’t follow.',
                at: o.at,
              }
            : o,
        ),
      )
    }
    for (const property of this.stored.get(key) ?? []) {
      const found = this.rendersOf(property)
        .flatMap(follow)
        .filter((o) => o.kind !== 'seen')
      // Several objects can have a property of this name: only when none of
      // them has a root is it certain
      const all = (kind: Outcome['kind']) =>
        found.length > 0 && found.every((o) => o.kind === kind)
      if (all('crash') || all('ok')) {
        outcomes.push(...found)
      } else {
        outcomes.push({
          kind: 'look',
          why: `Its component is passed on as ${property}, and what renders it isn't clear.`,
          at: here,
        })
      }
    }
    if (this.passed.has(key)) {
      outcomes.push({
        kind: 'look',
        why: 'Its component is passed on as a value, and what renders it isn’t clear.',
        at: here,
      })
    }
    return outcomes.length
      ? outcomes
      : [
          {
            kind: 'look',
            why: 'Nothing the codemod can see renders it.',
            at: here,
          },
        ]
  }

  private climb(
    usage: Usage,
    family: string,
    depth: number,
    seen: Set<string>,
  ): Outcome[] {
    const { module, node, parents } = usage
    return this.walk(
      module,
      [...parents, node],
      family,
      depth,
      new Set(),
    ).flatMap((o): Outcome[] => {
      if (o.kind !== 'out') return [o]
      const id = { file: module.file, name: o.name }
      if (!module.declared.has(o.name)) {
        return [{ kind: 'look', why: 'The codemod can’t see what renders it.' }]
      }
      return this.above(id, family, depth, seen).map((found): Outcome => {
        const above = o.inPart ? { ...found, inPart: true } : found
        if (above.kind !== 'crash') return above
        if (o.unsure) return { ...above, kind: 'look', why: o.unsure }
        // The element in the page, rather than the page's first line
        return above.at.startsWith(`${this.relative(module.file)}:`)
          ? { ...above, at: this.at(module, node) }
          : above
      })
    })
  }

  /** A default export that a framework renders: a Next.js route. */
  private entry(
    module: Module,
    here: string,
    family: string,
    depth: number,
  ): Outcome[] {
    const root = this.packageDir(module.file)
    const relative = path.relative(root, module.file).split(path.sep).join('/')
    const name = path.basename(module.file)
    const router = /^(?:src\/)?(app|pages)\//.exec(relative)
    if (!router) return []
    const top = path.join(root, router[0])
    let unsure: string | undefined
    const wraps = (file: string | null, slot: string): boolean => {
      const outer = file ? this.module(file) : null
      const exported = outer?.exports.get('default')
      if (!file || !exported) return false
      const id = this.exported(file, 'default')
      const around =
        id && 'file' in id
          ? this.canHold(id, family)
            ? this.slot(id, slot, family, depth + 1)
            : false
          : null
      if (around === null) {
        unsure ??= `It renders inside ${this.relative(file)}, which the codemod can't follow.`
      }
      return around === true
    }
    if (router[1] === 'pages') {
      if (!this.usesNext(root) || relative.includes('pages/api/')) return []
      if (/^_(?:app|document)\./.test(name)) {
        return [{ kind: 'crash', at: here }]
      }
      const app = EXTENSIONS.slice(1)
        .map((extension) => path.join(top, `_app${extension}`))
        .find(readable)
      const outer = app && this.module(app)
      if (
        outer &&
        this.mentionsRoot(outer, 0, outer.source.text.length, family)
      ) {
        unsure = `It renders inside ${this.relative(app)}, which the codemod can't follow.`
      }
    } else {
      if (!APP_ENTRY.test(name)) return []
      const own = /^(?:layout|template)\./.exec(name)?.[0].slice(0, -1)
      let slot = 'children'
      for (
        let dir = path.dirname(module.file);
        `${dir}${path.sep}`.startsWith(top);
        dir = path.dirname(dir)
      ) {
        const first = dir === path.dirname(module.file)
        for (const kind of ['template', 'layout']) {
          // A layout isn't inside itself, nor inside its template
          if (first && (own === kind || own === 'layout')) continue
          const file = EXTENSIONS.slice(1)
            .map((extension) => path.join(dir, kind + extension))
            .find(readable)
          if (file && wraps(file, slot)) return [{ kind: 'ok' }]
        }
        const folder = path.basename(dir)
        slot = folder.startsWith('@') ? folder.slice(1) : 'children'
      }
    }
    return [
      unsure
        ? { kind: 'look', why: unsure, at: here }
        : { kind: 'crash', at: here },
    ]
  }

  private packageDir(file: string): string {
    for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
      if (existsSync(path.join(dir, 'package.json')) || dir === this.cwd)
        return dir
      if (path.dirname(dir) === dir) return this.cwd
    }
  }

  private usesNext(root: string): boolean {
    try {
      const pkg = JSON.parse(
        readFileSync(path.join(root, 'package.json'), 'utf8'),
      )
      return Boolean(pkg.dependencies?.next ?? pkg.devDependencies?.next)
    } catch {
      return false
    }
  }

  spots(): RootSpot[] {
    const spots: RootSpot[] = []
    for (const usage of this.parts) {
      const { family, lone } = ROOT_PARTS.get(usage.part) as {
        family: string
        lone: boolean
      }
      const outcomes = this.climb(usage, family, 0, new Set()).filter(
        (o) => !o.inPart,
      )
      const crashes = outcomes.filter((o) => o.kind === 'crash')
      const looks = outcomes.filter((o) => o.kind === 'look')
      // v1 threw without the root too, so an app that works has it
      if (!crashes.length && (!lone || !looks.length)) continue
      const root = ROOT_FAMILIES[family].roots.includes(family)
        ? family
        : `${family}.Root`
      spots.push({
        file: this.relative(usage.module.file),
        line: usage.node.loc.start.line,
        part: usage.part,
        root,
        verdict: crashes.length ? 'crash' : 'look',
        v1: !lone,
        from: [
          ...new Set(
            (crashes.length ? crashes : looks).flatMap((o) => o.at ?? []),
          ),
        ].slice(0, 5),
        why: crashes.length
          ? `<${usage.part}> has no <${root}> around it, so it throws when it renders.${lone ? '' : ' v1 threw here too.'}`
          : looks[0].why,
      })
    }
    return spots.sort((a, b) =>
      a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line,
    )
  }
}

/**
 * Roots that a part can be wrapped in where it is. The rest need the whole
 * component around them (a table around its rows), or props to work.
 */
const WRAPS = new Set([
  'Admonition.Content',
  'Admonition.Description',
  'Admonition.Heading',
  'Admonition.Indicator',
  'Field.ErrorText',
  'Field.HelperText',
  'Field.Input',
  'Field.InputRoot',
  'Field.StatusIndicatorWithIcon',
  'Field.Textarea',
  'FileUpload.Description',
  'FileUpload.Heading',
  'FileUpload.Icon',
  'Popover.Body',
  'Popover.Footer',
  'Popover.Header',
  'Table.Table',
])

/** The file with the part wrapped in its root, or null when that isn't enough. */
export function wrapInRoot(text: string, spot: RootSpot): string | null {
  if (!WRAPS.has(spot.part)) return null
  let source: Source
  try {
    source = new Source(text, spot.file)
  } catch {
    return null
  }
  const member = spot.part.split('.')[1]
  const found = source.at(
    spot.line,
    ({ node }) =>
      node.type === 'JSXElement' &&
      nameOf(node.openingElement.name).endsWith(`.${member}`),
  )
  // A key belongs on the outer element
  if (!found || attributeOf(found.node.openingElement, 'key')) return null
  const { start, end, openingElement } = found.node
  const root = `${nameOf(openingElement.name).slice(0, -member.length)}Root`
  const indent = /^[^\S\n]*/.exec(
    text.slice(text.lastIndexOf('\n', start - 1) + 1),
  )?.[0]
  const inner = text.slice(start, end).replaceAll('\n', '\n  ')
  return splice(text, [
    {
      start,
      end,
      text: `<${root}>\n${indent}  ${inner}\n${indent}</${root}>`,
    },
  ])
}

/** The search on what a run wrote, or would have written. */
export function rootsAfterRun(
  result: Pick<RunResult, 'changed'>,
  options: { files: string[]; cwd: string },
): Promise<RootSpot[]> {
  return searchRoots({
    ...options,
    written: new Map(
      result.changed.map(({ file, after }) => [
        path.resolve(options.cwd, file),
        after,
      ]),
    ),
  })
}

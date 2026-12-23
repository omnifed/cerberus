/**
 * Which Cerberus packages a project has, under which names, and at which
 * version, however it asks for them:
 *
 * 1. the `package.json` spec: `^1.9.0`, `npm:@cerberus-design/react@1.9.0`,
 *    `jsr:1.9.0`;
 * 2. a package-manager catalog the spec points at (`catalog:`,
 *    `catalog:cerberus`): pnpm's `pnpm-workspace.yaml`, Yarn's `.yarnrc.yml`
 *    or Bun's root `package.json`, found by looking up from the project;
 * 3. the version installed in `node_modules`, looking up as Node does.
 *
 * The transforms read it for the Cerberus major version and the
 * `designSystem` name, the preflight for the installed version, and the
 * next steps for the install step.
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

export const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
] as const

export type DependencyField = (typeof DEPENDENCY_FIELDS)[number]

/** The Cerberus packages on npm, as `@cerberus-design/<id>`. */
export const NPM_PACKAGES = ['react', 'data-grid', 'signals'] as const
/** The Cerberus packages on JSR, as `@cerberus/<id>`. */
export const JSR_PACKAGES = [
  'panda-preset',
  'preset-acheron-theme',
  'preset-cerberus-theme',
  'preset-elysium-theme',
  'preset-oceanus-theme',
] as const

export type CerberusId =
  | (typeof NPM_PACKAGES)[number]
  | (typeof JSR_PACKAGES)[number]

const IDS = new Set<string>([...NPM_PACKAGES, ...JSR_PACKAGES])
const CERBERUS_NAME =
  /^(?:@cerberus-design\/|@cerberus\/|@jsr\/cerberus__)(.+)$/

/**
 * Which Cerberus package a registry name is, under any of its names:
 * `@cerberus-design/react`, `@cerberus/react` and `@jsr/cerberus__react` are
 * all `react`.
 */
export function cerberusId(name: string): CerberusId | null {
  const id = CERBERUS_NAME.exec(name)?.[1]
  return id && IDS.has(id) ? (id as CerberusId) : null
}

/** The registry a Cerberus package is published to in v2, under its name. */
export function registryName(id: CerberusId): string {
  return (NPM_PACKAGES as readonly string[]).includes(id)
    ? `@cerberus-design/${id}`
    : `@cerberus/${id}`
}

export interface Dependency {
  /** The name the project installs it under: its key in `package.json`. */
  name: string
  field: DependencyField
  /** The spec as `package.json` writes it: `catalog:cerberus`, `^1.9.0`. */
  spec: string
  /** The catalog the spec points at (`default` for `catalog:`). */
  catalog?: string
  /**
   * The spec after the catalog: what the package manager installs. `null`
   * when the spec points at a catalog that doesn't list it.
   */
  resolved: string | null
  /** The registry package: the npm or JSR name behind an alias. */
  package: string
  /** The version range the resolved spec asks for, else the installed version. */
  version: string | null
  /**
   * The version in `node_modules` (`null`: not installed), when it was read:
   * always for the Cerberus and Panda packages of a `readProject` project.
   */
  installed?: string | null
  /** The major version of `version`. */
  major: number | null
  /** Which Cerberus package it is, or `null`. */
  cerberus: CerberusId | null
}

/** Catalogs by name: `default` is `catalog:`. */
export interface Catalogs {
  /** The file that defines them: `pnpm-workspace.yaml`, `.yarnrc.yml`, `package.json`. */
  file: string
  format: 'yaml' | 'json'
  entries: Record<string, Record<string, string>>
}

export interface Installed {
  name: string
  version: string
}

export interface ResolveSources {
  catalogs?: Catalogs | null
  /** The package installed under a name, as `node_modules` has it. */
  installed?: (name: string) => Installed | null
}

/** `npm:<package>@<range>` and `jsr:<package>@<range>` (scoped or not). */
const ALIAS = /^(npm|jsr):((?:@[^/@]+\/)?[^@]+)(?:@(.*))?$/
const NOT_A_RANGE =
  /^(?:workspace|file|link|portal|patch|git|git\+\w+|https?|github):/

/** The package and range a spec asks for under `name`. */
export function parseSpec(
  name: string,
  spec: string,
): { package: string; range: string | null } {
  const alias = ALIAS.exec(spec)
  if (alias) {
    const [, protocol, pkg, range] = alias
    // `jsr:1.9.0` names no package: it's the key's, at that range
    if (protocol === 'jsr' && /^[\d^~<>=*]/.test(pkg)) {
      return { package: name, range: spec.slice(4) }
    }
    return { package: pkg, range: range ?? null }
  }
  if (NOT_A_RANGE.test(spec) || spec.includes('/')) {
    return { package: name, range: null }
  }
  return { package: name, range: spec }
}

/** The major version a range or version asks for: `^1.9.0` → 1. */
export function majorOf(range: string | null | undefined): number | null {
  const match = range ? /(\d+)(?:\.\d+)*/.exec(range) : null
  return match ? Number(match[1]) : null
}

/** The catalog name a spec points at, or `undefined` when it's no catalog. */
export function catalogName(spec: string): string | undefined {
  if (!spec.startsWith('catalog:')) return undefined
  return spec.slice('catalog:'.length).trim() || 'default'
}

/**
 * Resolve one dependency through its catalog, and through `node_modules`
 * when the spec says nothing about a version or a Cerberus package.
 */
export function resolveDependency(
  name: string,
  spec: string,
  field: DependencyField,
  sources: ResolveSources = {},
): Dependency {
  const catalog = catalogName(spec)
  const resolved =
    catalog === undefined
      ? spec
      : (sources.catalogs?.entries[catalog]?.[name] ?? null)
  const parsed =
    resolved === null
      ? { package: name, range: null }
      : parseSpec(name, resolved)
  const dependency: Dependency = {
    name,
    field,
    spec,
    ...(catalog === undefined ? {} : { catalog }),
    resolved,
    package: parsed.package,
    version: parsed.range,
    major: majorOf(parsed.range),
    cerberus: cerberusId(parsed.package) ?? cerberusId(name),
  }
  // `node_modules` settles what the spec doesn't: the version of a
  // Cerberus package, and whether a `workspace:` or unlisted catalog entry
  // is Cerberus at all
  const read = dependency.cerberus
    ? dependency.major === null
    : parsed.range === null
  if (read && sources.installed) {
    const installed = sources.installed(name)
    dependency.installed = installed?.version ?? null
    if (installed) {
      dependency.cerberus ??= cerberusId(installed.name)
      if (dependency.package === name) dependency.package = installed.name
      if (dependency.major === null) {
        dependency.version = installed.version
        dependency.major = majorOf(installed.version)
      }
    }
  }
  return dependency
}

/**
 * Every dependency of a `package.json`, resolved. A name in two fields keeps
 * its first place and the later field's spec, as `Object.assign` would.
 */
export function resolveDependencies(
  pkg: Record<string, any> | null | undefined,
  sources: ResolveSources = {},
): Dependency[] {
  const byName = new Map<string, Dependency>()
  for (const field of DEPENDENCY_FIELDS) {
    const deps = pkg?.[field]
    if (!deps || typeof deps !== 'object') continue
    for (const [name, spec] of Object.entries(deps)) {
      if (typeof spec !== 'string') continue
      byName.set(name, resolveDependency(name, spec, field, sources))
    }
  }
  return [...byName.values()]
}

/**
 * The Cerberus packages among a project's dependencies. A record (the merged
 * dependency fields) resolves without catalogs or `node_modules`.
 */
export function cerberusDependencies(
  deps: Record<string, string> | readonly Dependency[],
): Dependency[] {
  const list = Array.isArray(deps)
    ? (deps as readonly Dependency[])
    : resolveDependencies({ dependencies: deps })
  return list.filter((dep) => dep.cerberus)
}

/**
 * The major version of Cerberus React the project has (the Data Grid's when
 * it lists only the Data Grid), or `null` when nothing says.
 */
export function cerberusMajorOf(deps: readonly Dependency[]): number | null {
  const find = (id: CerberusId) =>
    deps.find((dep) => dep.cerberus === id && dep.major !== null)
  return (find('react') ?? find('data-grid'))?.major ?? null
}

/**
 * The `designSystem` a Panda config names: the Data Grid when the project has
 * it (it includes React), else React, under the name the project installs
 * it as.
 */
export function designSystemName(deps: readonly Dependency[]): string {
  const find = (id: CerberusId) => deps.find((dep) => dep.cerberus === id)
  return (find('data-grid') ?? find('react'))?.name ?? '@cerberus-design/react'
}

export const readJson = (file: string): Record<string, any> | null => {
  try {
    const value = JSON.parse(readFileSync(file, 'utf8'))
    return value && typeof value === 'object' ? value : null
  } catch {
    return null
  }
}

const readText = (file: string): string | null => {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

/** The folders from `dir` up to the file system root. */
function* upFrom(dir: string): Generator<string> {
  for (let at = path.resolve(dir); ; at = path.dirname(at)) {
    yield at
    if (path.dirname(at) === at) return
  }
}

/** The package installed under `name`, looking up from `dir` as Node does. */
export function installedPackage(dir: string, name: string): Installed | null {
  for (const at of upFrom(dir)) {
    const file = path.join(at, 'node_modules', name, 'package.json')
    if (existsSync(file)) {
      const pkg = readJson(file)
      const version = pkg?.version
      if (typeof version !== 'string') return null
      return {
        name: typeof pkg?.name === 'string' ? pkg.name : name,
        version,
      }
    }
  }
  return null
}

const unquote = (text: string) => {
  const trimmed = text.trim()
  const quote = trimmed[0]
  return (quote === "'" || quote === '"') && trimmed.endsWith(quote)
    ? trimmed.slice(1, -1)
    : trimmed
}

/** A YAML line without its comment (a `#` after a space, outside quotes). */
function stripComment(line: string) {
  let quote: string | null = null
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) {
      if (c === quote) quote = null
    } else if (c === "'" || c === '"') {
      quote = c
    } else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i)
    }
  }
  return line
}

/** The `key: value` of a YAML mapping line (the key may be quoted). */
function yamlPair(text: string): [string, string] | null {
  const match = /^('[^']*'|"[^"]*"|[^:'"\s][^:]*?)\s*:(?:\s+(.*))?$/.exec(text)
  return match ? [unquote(match[1]), unquote(match[2] ?? '')] : null
}

/** Names a parsed file can't set: they'd reach `Object.prototype`. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/** A record with no prototype, for names read from a file. */
const record = <T>(): Record<string, T> => Object.create(null)

/**
 * The `catalog:` and `catalogs:` mappings of a pnpm or Yarn YAML file. Reads
 * only block mappings, which is how both document them.
 */
export function parseYamlCatalogs(
  source: string,
): Record<string, Record<string, string>> {
  const entries = record<Record<string, string>>()
  let section: 'catalog' | 'catalogs' | null = null
  let named: string | null = null
  let namedIndent = -1
  for (const raw of source.split(/\r?\n/)) {
    const line = stripComment(raw).trimEnd()
    if (!line.trim()) continue
    const indent = line.length - line.trimStart().length
    const pair = yamlPair(line.trim())
    if (indent === 0) {
      section =
        pair?.[0] === 'catalog' || pair?.[0] === 'catalogs' ? pair[0] : null
      named = null
      namedIndent = -1
      continue
    }
    if (!section || !pair) continue
    const [key, value] = pair
    const safe = !UNSAFE_KEYS.has(key)
    if (section === 'catalog') {
      if (value && safe) (entries.default ??= record())[key] = value
      continue
    }
    if (namedIndent === -1 || indent <= namedIndent) {
      // A catalog name: an unsafe one skips its entries
      namedIndent = indent
      named = safe ? key : null
      if (named) entries[named] ??= record()
    } else if (named && value && safe) {
      entries[named][key] = value
    }
  }
  return entries
}

/** Bun's catalogs, at the top of the root `package.json` or in `workspaces`. */
function jsonCatalogs(
  pkg: Record<string, any>,
): Record<string, Record<string, string>> | null {
  const entries = record<Record<string, string>>()
  const add = (name: string, catalog: unknown) => {
    if (UNSAFE_KEYS.has(name) || !catalog || typeof catalog !== 'object') {
      return
    }
    const into = (entries[name] ??= record())
    for (const [key, spec] of Object.entries(catalog)) {
      if (!UNSAFE_KEYS.has(key) && typeof spec === 'string') into[key] = spec
    }
  }
  for (const from of [pkg, pkg.workspaces]) {
    if (!from || typeof from !== 'object' || Array.isArray(from)) continue
    add('default', from.catalog)
    if (from.catalogs && typeof from.catalogs === 'object') {
      for (const [name, catalog] of Object.entries(from.catalogs)) {
        add(name, catalog)
      }
    }
  }
  return Object.keys(entries).length ? entries : null
}

/**
 * The catalogs a project's `catalog:` specs point at: the nearest
 * `pnpm-workspace.yaml`, `.yarnrc.yml` or `package.json` from `dir` up that
 * defines any.
 */
export function findCatalogs(dir: string): Catalogs | null {
  for (const at of upFrom(dir)) {
    for (const name of ['pnpm-workspace.yaml', '.yarnrc.yml']) {
      const source = readText(path.join(at, name))
      if (source === null) continue
      const entries = parseYamlCatalogs(source)
      if (Object.keys(entries).length) {
        return { file: path.join(at, name), format: 'yaml', entries }
      }
    }
    const file = path.join(at, 'package.json')
    const pkg = existsSync(file) ? readJson(file) : null
    const entries = pkg && jsonCatalogs(pkg)
    if (entries) return { file, format: 'json', entries }
  }
  return null
}

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun'

const LOCKFILES: Array<[string, PackageManager]> = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
]

/**
 * The package manager of the project at `dir`: from the nearest lockfile, or
 * the nearest `packageManager` field, from `dir` up. npm when neither says.
 */
export function detectPackageManager(dir: string): PackageManager {
  for (const at of upFrom(dir)) {
    for (const [file, manager] of LOCKFILES) {
      if (existsSync(path.join(at, file))) return manager
    }
    const field = readJson(path.join(at, 'package.json'))?.packageManager
    const name = typeof field === 'string' ? field.split('@')[0] : ''
    if (name === 'pnpm' || name === 'yarn' || name === 'bun' || name === 'npm')
      return name
  }
  return 'npm'
}

export interface Project {
  packageManager: PackageManager
  /**
   * The catalogs its `catalog:` specs point at, with `file` relative to the
   * project's folder (`../../pnpm-workspace.yaml`). `null` when it uses none.
   */
  catalogs: Catalogs | null
  /** Every dependency, resolved. */
  dependencies: Dependency[]
  /** The command that builds the app, when it has a `build` script. */
  build?: string
}

/**
 * The project at `dir`: the nearest `package.json` from `dir` up, with its
 * dependencies resolved through catalogs and `node_modules`. `null` when
 * there is no `package.json`.
 */
export function readProject(dir: string): Project | null {
  for (const at of upFrom(dir)) {
    const project = projectIn(at)
    if (project) return project
  }
  return null
}

/** The project whose `package.json` is in `dir`, or `null` when there's none. */
export function projectIn(dir: string): Project | null {
  const file = path.join(dir, 'package.json')
  return existsSync(file) ? projectOf(dir, readJson(file)) : null
}

function projectOf(dir: string, pkg: Record<string, any> | null): Project {
  const usesCatalogs = DEPENDENCY_FIELDS.some((field) =>
    Object.values(pkg?.[field] ?? {}).some(
      (spec) => typeof spec === 'string' && spec.startsWith('catalog:'),
    ),
  )
  const found = usesCatalogs ? findCatalogs(dir) : null
  const catalogs = found && {
    ...found,
    file: path.relative(dir, found.file).split(path.sep).join('/'),
  }
  const dependencies = resolveDependencies(pkg, {
    catalogs: found,
    installed: (name) => installedPackage(dir, name),
  })
  // The next steps compare what is installed with what the specs ask for
  for (const dep of dependencies) {
    if (dep.installed === undefined && upgradable(dep)) {
      dep.installed = installedPackage(dir, dep.name)?.version ?? null
    }
  }
  const packageManager = detectPackageManager(dir)
  return {
    packageManager,
    catalogs,
    dependencies,
    ...(typeof pkg?.scripts?.build === 'string'
      ? { build: `${packageManager} run build` }
      : {}),
  }
}

/** A Cerberus or Panda package: what the codemod's install step upgrades. */
export function upgradable(dep: Dependency): boolean {
  return Boolean(dep.cerberus) || dep.name.startsWith('@pandacss/')
}

/**
 * Reads the project of the nearest `package.json` above a file, once per
 * folder: what a run gives each transform.
 */
export function projectReader() {
  const byDir = new Map<string, Project | null>()
  const read = (dir: string): Project | null => {
    if (byDir.has(dir)) return byDir.get(dir)!
    let project = projectIn(dir)
    if (!project) {
      const parent = path.dirname(dir)
      project = parent === dir ? null : read(parent)
    }
    byDir.set(dir, project)
    return project
  }
  return (file: string) => read(path.dirname(file))
}

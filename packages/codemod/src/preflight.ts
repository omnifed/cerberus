/**
 * What the interactive mode checks before a run: which Cerberus the project
 * has, and which files import it.
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { isCerberusSource } from './transforms/cerberus-imports'

export const CERBERUS_PACKAGES = ['@cerberus-design/react', '@cerberus/react']

export interface CerberusPackage {
  name: string
  /** The installed version, else the range `package.json` asks for. */
  version: string
  installed: boolean
  /** `1.9` is what the codemod migrates from; `v2` is already migrated. */
  status: 'supported' | 'older' | 'v2' | 'unknown'
}

const readJson = (file: string): Record<string, any> | null => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]

function status(version: string): CerberusPackage['status'] {
  const match = /(\d+)\.(\d+)/.exec(version) ?? /(\d+)/.exec(version)
  if (!match) return 'unknown'
  const [major, minor = 0] = match.slice(1).map(Number)
  if (major >= 2) return 'v2'
  return major === 1 && minor >= 9 ? 'supported' : 'older'
}

/**
 * The Cerberus React package of the nearest `package.json` that lists one,
 * from `cwd` up, with the version installed in `node_modules` when there is
 * one. `null` when no `package.json` lists it.
 */
export function cerberusPackage(cwd: string): CerberusPackage | null {
  const dir = path.resolve(cwd)
  const pkg = readJson(path.join(dir, 'package.json'))
  const deps = Object.assign(
    {},
    ...DEPENDENCY_FIELDS.map((field) => pkg?.[field] ?? {}),
  ) as Record<string, string>
  const name = CERBERUS_PACKAGES.find((n) => typeof deps[n] === 'string')
  if (name) {
    const installed = installedVersion(dir, name)
    const version = installed ?? deps[name]
    return {
      name,
      version,
      installed: Boolean(installed),
      status: status(version),
    }
  }
  const parent = path.dirname(dir)
  return parent === dir ? null : cerberusPackage(parent)
}

/** The version in `node_modules/<name>`, looking up from `dir` as Node does. */
function installedVersion(dir: string, name: string): string | null {
  for (let at = dir; ; at = path.dirname(at)) {
    const file = path.join(at, 'node_modules', name, 'package.json')
    if (existsSync(file)) {
      const version = readJson(file)?.version
      return typeof version === 'string' ? version : null
    }
    if (path.dirname(at) === at) return null
  }
}

// `\s*(?:\(\s*)?` rather than `\s*\(?\s*`: two optional runs of spaces in a
// row can match the same spaces many ways, which is slow on long runs
const SPECIFIER = /\b(?:from|import|require)\s*(?:\(\s*)?(['"])([^'"\n]+)\1/g

/** Whether a source file imports Cerberus React (any specifier it accepts). */
export function importsCerberus(source: string): boolean {
  for (const match of source.matchAll(SPECIFIER)) {
    if (isCerberusSource(match[2])) return true
  }
  return false
}

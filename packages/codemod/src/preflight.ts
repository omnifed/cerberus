/**
 * What the interactive mode checks before a run: which Cerberus the project
 * has, and which files import it.
 */
import path from 'node:path'
import { installedPackage, projectIn } from './packages'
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

function status(version: string): CerberusPackage['status'] {
  const match = /(\d+)\.(\d+)/.exec(version) ?? /(\d+)/.exec(version)
  if (!match) return 'unknown'
  const [major, minor = 0] = match.slice(1).map(Number)
  if (major >= 2) return 'v2'
  return major === 1 && minor >= 9 ? 'supported' : 'older'
}

/**
 * The Cerberus React package of the nearest `package.json` that lists one,
 * from `cwd` up, under the name it installs it as (an alias such as
 * `@cerberus/react` included). The version is the one installed in
 * `node_modules` when there is one, else the version the spec resolves to
 * through its catalog, else the spec. `null` when no `package.json` lists it.
 */
export function cerberusPackage(cwd: string): CerberusPackage | null {
  const dir = path.resolve(cwd)
  const react = projectIn(dir)?.dependencies.find(
    (dep) => dep.cerberus === 'react',
  )
  if (react) {
    const installed = installedPackage(dir, react.name)?.version
    const version = installed ?? react.version ?? react.spec
    return {
      name: react.name,
      version,
      installed: Boolean(installed),
      status: status(version),
    }
  }
  const parent = path.dirname(dir)
  return parent === dir ? null : cerberusPackage(parent)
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

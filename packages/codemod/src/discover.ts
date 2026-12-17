/**
 * Finds the files to transform: JS/TS, CSS/SCSS and HTML under the given
 * paths. Follows `.gitignore` files and always skips the folders below and
 * `*.d.ts`.
 */
import ignore, { type Ignore } from 'ignore'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

/** Folders that are never scanned, ignored by git or not. */
export const SKIPPED_DIRECTORIES = new Set([
  '.git',
  '.next',
  'build',
  'dist',
  'node_modules',
  'styled-system',
])

const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|css|scss|html)$/
const DECLARATION_FILE = /\.d\.[cm]?ts$/

export function isSourceFile(file: string): boolean {
  return SOURCE_FILE.test(file) && !DECLARATION_FILE.test(file)
}

interface IgnoreRules {
  /** The folder the `.gitignore` is in. */
  base: string
  rules: Ignore
}

function readIgnore(dir: string): IgnoreRules | null {
  const file = path.join(dir, '.gitignore')
  if (!existsSync(file)) return null
  return { base: dir, rules: ignore().add(readFileSync(file, 'utf8')) }
}

/** The folder holding `.git` at or above `dir`, if any. */
export function findGitRoot(dir: string): string | null {
  let current = path.resolve(dir)
  let previous = ''
  while (current !== previous) {
    if (existsSync(path.join(current, '.git'))) return current
    previous = current
    current = path.dirname(current)
  }
  return null
}

/** The `.gitignore` files from the git root down to `dir`, outermost first. */
function ancestorIgnores(dir: string): IgnoreRules[] {
  const root = findGitRoot(dir)
  if (!root) return []
  const folders = [root]
  for (const part of path.relative(root, dir).split(path.sep).filter(Boolean)) {
    folders.push(path.join(folders[folders.length - 1], part))
  }
  return folders
    .map(readIgnore)
    .filter((rules): rules is IgnoreRules => rules !== null)
}

function isIgnored(target: string, isDirectory: boolean, chain: IgnoreRules[]) {
  return chain.some(({ base, rules }) => {
    const relative = path.relative(base, target).split(path.sep).join('/')
    if (!relative || relative.startsWith('..')) return false
    return rules.ignores(isDirectory ? `${relative}/` : relative)
  })
}

const MDX_FILE = /\.mdx$/

function walk(
  dir: string,
  chain: IgnoreRules[],
  files: string[],
  accept: (name: string) => boolean,
) {
  const own = readIgnore(dir)
  const rules = own ? [...chain, own] : chain
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (SKIPPED_DIRECTORIES.has(entry.name)) continue
      if (isIgnored(full, true, rules)) continue
      walk(full, rules, files, accept)
    } else if (entry.isFile() && accept(entry.name)) {
      if (!isIgnored(full, false, rules)) files.push(full)
    }
  }
}

/**
 * The absolute paths of the source files under `paths` (files or folders,
 * relative to `cwd`), sorted and without duplicates. A file named directly is
 * kept even when git ignores it.
 */
export function discoverFiles(paths: string[], cwd: string): string[] {
  return discover(paths, cwd, isSourceFile)
}

/**
 * The `.mdx` files under `paths`, found like `discoverFiles` finds source
 * files. The codemod doesn't transform MDX; it lists the ones that import
 * Cerberus.
 */
export function discoverMdxFiles(paths: string[], cwd: string): string[] {
  return discover(paths, cwd, (file) => MDX_FILE.test(file))
}

function discover(
  paths: string[],
  cwd: string,
  accept: (file: string) => boolean,
): string[] {
  const files: string[] = []
  for (const given of paths) {
    const full = path.resolve(cwd, given)
    if (!existsSync(full)) throw new Error(`No such file or folder: ${given}`)
    if (statSync(full).isDirectory()) {
      walk(full, ancestorIgnores(path.dirname(full)), files, accept)
    } else if (accept(full)) {
      files.push(full)
    }
  }
  return [...new Set(files)].sort()
}

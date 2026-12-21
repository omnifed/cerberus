/**
 * The public exports of `@cerberus-design/react@1.9.0`, and the members of
 * each object its `components/*\/parts.ts` files export, read from the
 * `v1.9.0` git tag. The result is committed as
 * `tests/codemod/data/v1.9.0-exports.json`, so CI needs no git tags, and a
 * test rebuilds it from the tag when the tag is there, to check it.
 * Regenerate it with:
 *
 *   bun tests/codemod/utils/v1-snapshot.ts
 */
import { SLOT_FAMILIES } from '@cerberus-design/codemod'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  collectExports,
  namespaceMembers,
  type ExportKind,
  type ReadSource,
} from './collect-exports'
import {
  readPrimitives,
  readSlotRecipes,
  type V1Primitive,
  type V1RecipeVariant,
} from './v1-recipes'

export const V1_TAG = 'v1.9.0'
const REPO = path.resolve(import.meta.dir, '../../..')
const SRC = 'packages/react/src'
export const SNAPSHOT_FILE = path.join(
  import.meta.dir,
  '../data/v1.9.0-exports.json',
)

export interface V1Snapshot {
  tag: string
  /** Every export of the package root, with its kind. */
  exports: Record<string, ExportKind>
  /**
   * The members of each namespace-style export (`TableParts`, `Slider`), each
   * with the v1 identifier it points at (`TableParts.Header` → `Thead`).
   */
  namespaces: Record<string, Record<string, string | null>>
  /** The exports of each deep path (`@cerberus-design/react/<folder>`). */
  deepPaths: Record<string, string[]>
  /**
   * Each object a `components/<folder>/parts.ts` exports (`TableParts`,
   * `Clipboard`): its folder, and each member with the v1 identifier it
   * points at (`Header` → `Thead`).
   */
  parts: Record<
    string,
    { folder: string; members: Record<string, string | null> }
  >
  /**
   * Each primitive in a `components/<folder>/primitives.tsx`: its recipe and
   * the slot it styled with its own variants (`null`: `withNoRecipe`).
   */
  primitives: Record<string, V1Primitive>
  /**
   * The slot recipes of `panda-preset/src/recipes/slots` that the codemod's
   * `SLOT_FAMILIES` names: the slots each variant styles, and its default.
   */
  slotRecipes: Record<string, Record<string, V1RecipeVariant>>
}

function git(args: string[]) {
  return execFileSync('git', args, {
    cwd: REPO,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 64 * 1024 * 1024,
  })
}

/** Whether the tag is in this checkout (CI clones without tags). */
export function hasV1Tag() {
  try {
    git(['rev-parse', '--verify', '--quiet', `${V1_TAG}^{commit}`])
    return true
  } catch {
    return false
  }
}

export function buildV1Snapshot(): V1Snapshot {
  const sources = new Map<string, string | null>()
  const read: ReadSource = (file) => {
    if (!sources.has(file)) {
      let source: string | null = null
      try {
        source = git(['show', `${V1_TAG}:${file}`])
      } catch {}
      sources.set(file, source)
    }
    return sources.get(file) ?? null
  }

  const root = collectExports(`${SRC}/index.ts`, read)
  const exports: Record<string, ExportKind> = {}
  const namespaces: V1Snapshot['namespaces'] = {}
  for (const [name, info] of [...root].sort(([a], [b]) => a.localeCompare(b))) {
    exports[name] = info.kind
    const members = namespaceMembers(info, read)
    if (Object.keys(members).length) namespaces[name] = members
  }

  const folders = git([
    'ls-tree',
    '-d',
    '--name-only',
    `${V1_TAG}:${SRC}/components`,
  ])
    .split('\n')
    .filter(Boolean)
  const deepPaths: Record<string, string[]> = {}
  const parts: V1Snapshot['parts'] = {}
  const primitives: V1Snapshot['primitives'] = {}
  for (const folder of folders) {
    const primitivesFile = ['primitives.tsx', 'primitives.ts']
      .map((name) => `${SRC}/components/${folder}/${name}`)
      .find((file) => read(file) !== null)
    if (primitivesFile) {
      Object.assign(primitives, readPrimitives(read(primitivesFile) as string))
    }

    const index = ['index.ts', 'index.tsx']
      .map((name) => `${SRC}/components/${folder}/${name}`)
      .find((file) => read(file) !== null)
    if (index)
      deepPaths[folder] = [...collectExports(index, read).keys()].sort()

    const file = `${SRC}/components/${folder}/parts.ts`
    if (read(file) === null) continue
    for (const [name, info] of collectExports(file, read)) {
      const members = namespaceMembers(info, read)
      if (Object.keys(members).length) parts[name] = { folder, members }
    }
  }

  // The recipes the codemod's slot table relies on, each read in full (a
  // variant built by code fails the read rather than being skipped)
  const wanted = new Set(Object.values(SLOT_FAMILIES).map((f) => f.recipe))
  const slotRecipes: V1Snapshot['slotRecipes'] = {}
  const SLOTS = 'packages/panda-preset/src/recipes/slots'
  for (const file of git(['ls-tree', '--name-only', `${V1_TAG}:${SLOTS}`])
    .split('\n')
    .filter((f) => f.endsWith('.ts'))) {
    const source = read(`${SLOTS}/${file}`) as string
    if (![...wanted].some((name) => source.includes(`const ${name}:`))) continue
    for (const [name, recipe] of Object.entries(
      readSlotRecipes(source, file),
    )) {
      if (wanted.has(name)) slotRecipes[name] = recipe
    }
  }
  const sorted = <T>(record: Record<string, T>) =>
    Object.fromEntries(
      Object.entries(record).sort(([a], [b]) => a.localeCompare(b)),
    )

  return {
    tag: V1_TAG,
    exports,
    namespaces,
    deepPaths,
    parts: sorted(parts),
    primitives: sorted(primitives),
    slotRecipes: sorted(slotRecipes),
  }
}

if (import.meta.main) {
  writeFileSync(
    SNAPSHOT_FILE,
    `${JSON.stringify(buildV1Snapshot(), null, 2)}\n`,
  )
  console.log(`Wrote ${path.relative(REPO, SNAPSHOT_FILE)}`)
}

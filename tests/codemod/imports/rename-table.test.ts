/**
 * The rename table is written by hand. These tests hold it to the real
 * exports: the `v1.9.0` snapshot on one side, the current v2 source on the
 * other.
 */
import {
  DEEP_PATH_MOVES,
  DEEP_PATH_RENAMES,
  MEMBER_RENAMES,
  PROP_MEMBER_RENAMES,
  RENAME_TABLE,
  type Target,
} from '@cerberus-design/codemod'
import * as React from '@cerberus-design/react'
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { collectExports } from '../utils/collect-exports'
import {
  SNAPSHOT_FILE,
  buildV1Snapshot,
  hasV1Tag,
  type V1Snapshot,
} from '../utils/v1-snapshot'

const REPO = path.resolve(import.meta.dir, '../../..')
const SRC = 'packages/react/src'
const v1: V1Snapshot = JSON.parse(readFileSync(SNAPSHOT_FILE, 'utf8'))

const readV2 = (file: string) => {
  const full = path.join(REPO, file)
  return existsSync(full) ? readFileSync(full, 'utf8') : null
}
const v2 = collectExports(`${SRC}/index.ts`, readV2)
const runtime = React as unknown as Record<string, Record<string, unknown>>

/** v1 exports that v2 still exports under the same name but changed. */
const SAME_NAME_RENAMES = new Set([
  'FieldStatusIndicatorProps',
  'NotificationHeading',
  'NotificationHeadingProps',
  'NotificationParts',
])

const isPart = (member: string) => /^[A-Z]/.test(member)

/** Where `owner.member` ends up: a v2 path, or `null` when it's flagged. */
function memberTarget(namespace: string, owner: string, member: string) {
  const renamed =
    MEMBER_RENAMES[owner]?.[member] ?? PROP_MEMBER_RENAMES[owner]?.[member]
  if (renamed === undefined) return `${namespace}.${member}`
  if (typeof renamed !== 'string') return null
  return renamed ? `${namespace}.${renamed}` : namespace
}

/** Whether a dotted v2 path is a defined runtime value. */
function existsAtRuntime(dotted: string) {
  const [ns, member] = dotted.split('.')
  const value = runtime[ns]
  return member ? value?.[member] !== undefined : value !== undefined
}

/** The v2 path a table entry points at, for comparison. */
function describeTarget(target: Target) {
  switch (target.kind) {
    case 'member':
      return `${target.namespace}.${target.member}`
    case 'parts':
      return target.namespace
    case 'rename':
      return target.name
    case 'flag':
      return 'flag'
  }
}

describe('v1.9.0 export snapshot', () => {
  test.skipIf(!hasV1Tag())('matches the v1.9.0 git tag', () => {
    expect(buildV1Snapshot()).toEqual(v1)
  })

  test('is the 1.9.0 package', () => {
    expect(v1.tag).toBe('v1.9.0')
    expect(Object.keys(v1.exports).length).toBeGreaterThan(800)
  })
})

describe('rename table', () => {
  test('maps or removes every v1 export that v2 dropped', () => {
    const missing = Object.keys(v1.exports).filter(
      (name) => !v2.has(name) && !RENAME_TABLE.has(name),
    )
    expect(missing).toEqual([])
  })

  test('only lists v1 exports', () => {
    const unknown = [...RENAME_TABLE.keys()].filter((name) => !v1.exports[name])
    expect(unknown).toEqual([])
  })

  test('only renames names that v2 dropped, or that changed meaning', () => {
    const kept = [...RENAME_TABLE]
      .filter(([name, target]) => v2.has(name) && target.kind !== 'flag')
      .map(([name]) => name)
      .filter((name) => !SAME_NAME_RENAMES.has(name))
    expect(kept).toEqual([])
  })

  test('points every rename at a v2 export', () => {
    const broken = [...RENAME_TABLE]
      .filter(([, target]) => {
        if (target.kind === 'member') {
          return !existsAtRuntime(`${target.namespace}.${target.member}`)
        }
        if (target.kind === 'parts') return !existsAtRuntime(target.namespace)
        if (target.kind === 'rename') return !v2.has(target.name)
        return false
      })
      .map(([name, target]) => `${name} → ${describeTarget(target)}`)
    expect(broken).toEqual([])
  })

  test('keeps value renames values and type renames types', () => {
    const mismatched = [...RENAME_TABLE]
      .filter(([name, target]) => {
        if (target.kind !== 'rename') return false
        return v1.exports[name] !== v2.get(target.name)?.kind
      })
      .map(([name]) => name)
    expect(mismatched).toEqual([])
  })

  test('flags every removed name with a guide link', () => {
    for (const [, target] of RENAME_TABLE) {
      if (target.kind !== 'flag') continue
      expect(target.message.length).toBeGreaterThan(10)
      expect(target.url).toStartWith(
        'https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#',
      )
    }
  })
})

describe('v1 namespaces and *Parts objects', () => {
  const namespaces = Object.entries(v1.namespaces)

  test('every part of a *Parts object exists on its v2 namespace', () => {
    const broken: string[] = []
    for (const [owner, members] of namespaces) {
      const target = RENAME_TABLE.get(owner)
      if (target?.kind !== 'parts') continue
      for (const member of Object.keys(members).filter(isPart)) {
        const to = memberTarget(target.namespace, owner, member)
        if (to && !existsAtRuntime(to))
          broken.push(`${owner}.${member} → ${to}`)
      }
    }
    expect(broken).toEqual([])
  })

  test('a *Parts member and the flat name it pointed at end up in the same place', () => {
    const disagree: string[] = []
    for (const [owner, members] of namespaces) {
      const target = RENAME_TABLE.get(owner)
      if (target?.kind !== 'parts') continue
      for (const [member, value] of Object.entries(members)) {
        const flat = value ? RENAME_TABLE.get(value) : undefined
        if (!isPart(member) || !flat || flat.kind === 'flag') continue
        const viaParts = memberTarget(target.namespace, owner, member)
        if (viaParts !== describeTarget(flat)) {
          disagree.push(
            `${owner}.${member} → ${viaParts}, ${value} → ${describeTarget(flat)}`,
          )
        }
      }
    }
    expect(disagree).toEqual([])
  })

  test('every part of a v1 namespace exists in v2 or is renamed', () => {
    const broken: string[] = []
    for (const [owner, members] of namespaces) {
      if (RENAME_TABLE.has(owner) || !runtime[owner]) continue
      for (const member of Object.keys(members).filter(isPart)) {
        const to = memberTarget(owner, owner, member)
        if (to && !existsAtRuntime(to)) broken.push(`${owner}.${member}`)
      }
    }
    expect(broken).toEqual([])
  })
})

describe('deep paths', () => {
  const v2DeepExports = (folder: string) => {
    const index = ['index.ts', 'index.tsx']
      .map((name) => `${SRC}/components/${folder}/${name}`)
      .find((file) => readV2(file) !== null)
    return index ? collectExports(index, readV2) : null
  }

  test('every v1 deep path still resolves in v2', () => {
    const missing = Object.keys(v1.deepPaths)
      .map((folder) => DEEP_PATH_RENAMES[folder] ?? folder)
      .filter((folder) => !v2DeepExports(folder))
    expect(missing).toEqual([])
  })

  test('every name imported from a v1 deep path is exported by its v2 deep path', () => {
    const missing: string[] = []
    for (const [folder, names] of Object.entries(v1.deepPaths)) {
      const moved = DEEP_PATH_RENAMES[folder] ?? folder
      const exports = v2DeepExports(moved)
      if (!exports) continue
      for (const name of names) {
        const target = RENAME_TABLE.get(name)
        if (target?.kind === 'flag') continue
        const elsewhere = DEEP_PATH_MOVES[folder]?.[name]
        if (elsewhere) {
          if (!v2DeepExports(elsewhere)?.has(name)) {
            missing.push(`${folder}: ${name} → ${elsewhere}: ${name}`)
          }
          continue
        }
        const needed =
          target?.kind === 'member' || target?.kind === 'parts'
            ? target.namespace
            : target?.kind === 'rename'
              ? target.name
              : name
        if (!exports.has(needed))
          missing.push(`${folder}: ${name} → ${moved}: ${needed}`)
      }
    }
    expect(missing).toEqual([])
  })
})

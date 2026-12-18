/**
 * Every member of a v1 `*Parts` object (and of the other objects a v1
 * `parts.ts` exports, `Clipboard` and `Collapsible`) must reach the same
 * component in v2 once the codemod rewrites it: `TableParts.Header` was
 * `Thead`, and becomes `Table.Header`, which must be v2's `Thead`.
 *
 * v1 members come from the `parts` of the v1.9.0 snapshot
 * (`tests/codemod/data/v1.9.0-exports.json`); v2 members from the
 * `Object.assign` namespaces in `packages/react/src/components/*\/api.ts`.
 * A component v2 only renamed is in `RENAMED`, with the reason.
 *
 * It also holds `V1_OBJECTS` (the v1 objects whose members changed meaning)
 * to both: `members` must be the v1 object's members, and `v2Members` the
 * v2 namespace's members that the v1 object didn't have.
 */
import {
  MEMBER_RENAMES,
  PROP_MEMBER_RENAMES,
  RENAME_TABLE,
  V1_OBJECTS,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import jscodeshift from 'jscodeshift'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import {
  SNAPSHOT_FILE,
  buildV1Snapshot,
  hasV1Tag,
  type V1Snapshot,
} from '../utils/v1-snapshot'

const COMPONENTS = path.resolve(
  import.meta.dir,
  '../../../packages/react/src/components',
)
const v1: V1Snapshot = JSON.parse(readFileSync(SNAPSHOT_FILE, 'utf8'))
const j = jscodeshift.withParser('tsx')

interface V2Namespace {
  /** The component the namespace itself is: `Table` is `TableEl`. */
  self: string
  /** Each member and the identifier it is. */
  members: Record<string, string>
}

/** `export const X = Object.assign(Root, { A: B })` in every `api.ts`. */
function v2Namespaces(): Record<string, V2Namespace> {
  const namespaces: Record<string, V2Namespace> = {}
  for (const folder of readdirSync(COMPONENTS)) {
    let source: string
    try {
      source = readFileSync(path.join(COMPONENTS, folder, 'api.ts'), 'utf8')
    } catch {
      continue
    }
    j(source)
      .find(j.VariableDeclarator, {
        init: {
          type: 'CallExpression',
          callee: { object: { name: 'Object' }, property: { name: 'assign' } },
        },
      })
      .forEach((p: any) => {
        const [self, object] = p.node.init.arguments
        const members: Record<string, string> = {}
        for (const property of object.properties) {
          members[property.key.name] = property.value.name
        }
        namespaces[p.node.id.name] = { self: self.name, members }
      })
  }
  return namespaces
}

const v2 = v2Namespaces()

/**
 * v1 components that v2 kept but renamed: the v1 identifier → the v2 one.
 * Only a rename belongs here; a component that changed is a bug in the
 * codemod's tables, or a flag.
 */
const RENAMED: Record<string, { v2: string; reason: string }> = {
  Button: {
    v2: 'ButtonEl',
    reason: 'The Button namespace is the ButtonEl component itself',
  },
  CopyText: {
    v2: 'ClipboardCopyText',
    reason: 'v2 names every Clipboard part Clipboard<Part>',
  },
  CopyIndicator: {
    v2: 'ClipboardCopyIndicator',
    reason: 'v2 names every Clipboard part Clipboard<Part>',
  },
  TriggerWithTooltip: {
    v2: 'ClipboardTriggerWithTooltip',
    reason: 'v2 names every Clipboard part Clipboard<Part>',
  },
  DatePickerInputEl: {
    v2: 'DatePickerInput',
    reason:
      'The raw input lost its El suffix; v1 DatePickerInput is DatePicker.InputGroup',
  },
  DialogHeading: { v2: 'DialogTitle', reason: "Ark UI's name for the part" },
  NotificationHeading: {
    v2: 'NotificationTitle',
    reason: "Ark UI's name for the part",
  },
  FieldStatusIndicator: {
    v2: 'FieldStatusIndicatorWithIcon',
    reason:
      "v2 FieldStatusIndicator is the bare span; v1's had the icon (guide §5)",
  },
  Caption: {
    v2: 'TableCaption',
    reason: 'v2 names every Table part Table<Part>',
  },
  Tbody: { v2: 'TableBody', reason: 'v2 names every Table part Table<Part>' },
  Td: { v2: 'TableCell', reason: 'v2 names every Table part Table<Part>' },
  Tfoot: { v2: 'TableFooter', reason: 'v2 names every Table part Table<Part>' },
  Th: { v2: 'TableHeaderCol', reason: 'v2 names every Table part Table<Part>' },
  Thead: { v2: 'TableHeader', reason: 'v2 names every Table part Table<Part>' },
  Tr: { v2: 'TableRow', reason: 'v2 names every Table part Table<Part>' },
  TableEl: {
    v2: 'TableTable',
    reason:
      'v1 TableEl was the <table>; v2 TableEl is the whole table, and TableTable the <table>',
  },
}

/**
 * Every v1 object the codemod treats as parts: what a `parts.ts` exports,
 * and the other `*Parts` exports (`FileUploadParts`, `RatingParts`).
 */
const V1_PARTS: Record<string, Record<string, string | null>> = {
  ...Object.fromEntries(
    Object.entries(v1.namespaces).filter(
      ([name]) => RENAME_TABLE.get(name)?.kind === 'parts',
    ),
  ),
  ...Object.fromEntries(
    Object.entries(v1.parts).map(([name, { members }]) => [name, members]),
  ),
}

/** Where the codemod sends `Object.Member`: a v2 path, or a flag. */
function codemodTarget(object: string, member: string) {
  const target = RENAME_TABLE.get(object)
  // `Clipboard` and `Collapsible` kept their name
  const namespace = target?.kind === 'parts' ? target.namespace : object
  const rewrite = V1_OBJECTS[namespace]?.rewrites[member]
  const renamed =
    MEMBER_RENAMES[object]?.[member] ??
    PROP_MEMBER_RENAMES[namespace]?.[member] ??
    // Only the v1 object itself changed meaning: not `TabsParts`
    (target?.kind === 'parts' ? undefined : rewrite?.to)
  if (renamed !== undefined && typeof renamed !== 'string') {
    return { namespace, flag: renamed.rule }
  }
  return { namespace, member: renamed ?? member }
}

/**
 * Where each member of a v1 object goes, against where it should: the
 * mismatches, and the `RENAMED` entries that explained a difference.
 */
function check(object: string, members: Record<string, string | null>) {
  const mismatches: string[] = []
  const used: string[] = []
  for (const [member, identifier] of Object.entries(members)) {
    const where = `${object}.${member}`
    const target = codemodTarget(object, member)
    const namespace = v2[target.namespace]
    if (!namespace) {
      mismatches.push(`${where}: no v2 namespace ${target.namespace}`)
      continue
    }
    if ('flag' in target) {
      // v2 dropped the component, so its flat v1 export is flagged too
      const flat = identifier ? RENAME_TABLE.get(identifier) : undefined
      if (flat?.kind !== 'flag') {
        mismatches.push(`${where}: flagged, but ${identifier} isn't`)
      }
      continue
    }
    const path = target.member
      ? `${target.namespace}.${target.member}`
      : target.namespace
    const reached = target.member
      ? namespace.members[target.member]
      : namespace.self
    if (identifier && RENAMED[identifier]) used.push(identifier)
    const expected = identifier && (RENAMED[identifier]?.v2 ?? identifier)
    if (reached !== expected) {
      mismatches.push(`${where} (${identifier}) → ${path} (${reached})`)
    }
  }
  return { mismatches, used }
}

describe('v1 parts.ts members reach the same v2 component', () => {
  test.skipIf(!hasV1Tag())('the parts snapshot matches the v1.9.0 tag', () => {
    expect(buildV1Snapshot().parts).toEqual(v1.parts)
  })

  test('the snapshot has every v1 parts.ts object', () => {
    expect(Object.keys(v1.parts)).toHaveLength(25)
  })

  test('so does every other v1 *Parts object', () => {
    expect(Object.keys(V1_PARTS).length).toBeGreaterThan(
      Object.keys(v1.parts).length,
    )
  })

  for (const [object, members] of Object.entries(V1_PARTS)) {
    test(object, () => {
      expect(check(object, members).mismatches).toEqual([])
    })
  }

  test('every rename in the allowlist is used, and the flat export agrees', () => {
    const used = new Set(
      Object.entries(V1_PARTS).flatMap(
        ([object, members]) => check(object, members).used,
      ),
    )
    expect(Object.keys(RENAMED).filter((name) => !used.has(name))).toEqual([])
    for (const [name, { v2: renamed }] of Object.entries(RENAMED)) {
      const flat = RENAME_TABLE.get(name)
      if (flat?.kind !== 'member') continue
      // `Thead` → `Table.Header`, which is `TableHeader`
      expect([name, v2[flat.namespace]?.members[flat.member]]).toEqual([
        name,
        renamed,
      ])
    }
  })
})

describe('V1_OBJECTS member lists', () => {
  for (const [name, object] of Object.entries(V1_OBJECTS)) {
    test(name, () => {
      const v1Members = Object.keys(v1.namespaces[name] ?? {}).sort()
      expect(v1Members.length).toBeGreaterThan(0)
      expect([...object.members].sort()).toEqual(v1Members)
      const v2Members = Object.keys(v2[name].members)
        .filter((member) => !v1Members.includes(member))
        .sort()
      expect([...object.v2Members].sort()).toEqual(v2Members)
      // v1-only members and rewrites are v1 members
      for (const member of [
        ...(object.v1Only ?? []),
        ...Object.keys(object.rewrites),
      ]) {
        expect(v1Members).toContain(member)
      }
      // Each rewrite lands on a v2 member, or on the namespace itself
      for (const rewrite of Object.values(object.rewrites)) {
        if (rewrite.to)
          expect(Object.keys(v2[name].members)).toContain(rewrite.to)
      }
    })
  }
})

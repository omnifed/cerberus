/**
 * The data the migration and codemod pages draw comes from the codemod:
 * `rules.json` from its rules and the TODO comments in the fixtures, and
 * `tour.json` from a run on a small v1 app. `CODEMOD_RECORD=1` updates both.
 */
import {
  RULES,
  TRANSFORM_GROUPS,
  findTodos,
  transformSource,
  RULE_CHOICES,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { TOUR_APP } from './tour-app'

const CODEMOD = path.resolve(import.meta.dir, '..')
const DATA = path.resolve(CODEMOD, '../../docs/data/migration')
/** The files the tour opens. */
const SHOWN = [
  'src/booking-dialog.tsx',
  'src/trip-filters.tsx',
  'panda.config.ts',
]

function matches(name: string, data: unknown) {
  const file = path.join(DATA, name)
  const text = `${JSON.stringify(data, null, 2)}\n`
  if (process.env.CODEMOD_RECORD) writeFileSync(file, text)
  expect(existsSync(file) ? readFileSync(file, 'utf8') : '').toBe(text)
}

/** The first TODO each rule writes in the fixtures. */
function messages() {
  const found = new Map<string, { message: string; section: string }>()
  // Sorted, because the order readdir returns differs between machines
  const dirs = readdirSync(CODEMOD, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  for (const dir of dirs) {
    for (const file of readdirSync(path.join(CODEMOD, dir)).sort()) {
      if (!/\.output\.\w+$/.test(file)) continue
      const source = readFileSync(path.join(CODEMOD, dir, file), 'utf8')
      for (const { rule, message, url } of findTodos(source)) {
        if (rule && !found.has(rule))
          found.set(rule, { message, section: url.split('#')[1] })
      }
    }
  }
  return found
}

describe('the data on the migration pages', () => {
  test('rules.json has every rule (CODEMOD_RECORD=1 updates it)', () => {
    const shown = messages()
    const rules = Object.entries(RULES).map(([id, rule]) => ({
      id,
      ...rule,
      // The codemod asks about these itself, on both paths
      ...(id in RULE_CHOICES ? { agent: 'ask' } : {}),
      ...shown.get(id),
    }))
    expect(rules.filter((rule) => !('message' in rule))).toEqual([])
    matches('rules.json', rules)
  })

  test('tour.json is a real run (CODEMOD_RECORD=1 updates it)', () => {
    const files = Object.entries(TOUR_APP).map(([file, before]) => {
      const { output, edits } = transformSource(before, {
        file,
        transforms: TRANSFORM_GROUPS.v2,
      })
      const counts: Record<string, number> = {}
      for (const { transform } of edits)
        counts[transform] = (counts[transform] ?? 0) + 1
      return {
        file,
        edits: counts,
        ...(SHOWN.includes(file) ? { before, after: output } : {}),
      }
    })
    matches('tour.json', files)
  })
})

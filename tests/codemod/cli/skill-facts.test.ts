/**
 * The facts the skill ships (`references/v2-facts.md`, `rules.md`) hold for
 * the real v2 package, so an agent never has to check them in node_modules.
 * The prop types it names are in `tests/types/skill-facts.types.tsx`.
 */
import { skillSource } from '@cerberus-design/codemod'
import * as cerberus from '@cerberus-design/react'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { closableTag, gradientTag, tag } from 'styled-system/recipes'

const read = (file: string) =>
  readFileSync(path.join(skillSource(), file), 'utf8')
const FACTS = read('references/v2-facts.md')
const ALL = [read('SKILL.md'), read('references/rules.md'), FACTS].join('\n')
const TYPES = readFileSync(
  path.resolve(import.meta.dir, '../../types/skill-facts.types.tsx'),
  'utf8',
)

/** Names of v1 only, on the left of a rename. */
const V1_ONLY = new Set(['ButtonParts.Root'])

describe('the facts in the skill', () => {
  test('every Component.Part it names is in the v2 package', () => {
    const names = new Set(
      [...ALL.matchAll(/(?<![\w./])([A-Z][A-Za-z]+)\.([A-Z][A-Za-z]+)\b/g)].map(
        ([name]) => name,
      ),
    )
    // `C.x` stands for any component; config and file names aren't parts
    const parts = [...names].filter((name) => !V1_ONLY.has(name))
    expect(parts.length).toBeGreaterThan(20)
    const missing = parts.filter((name) => {
      const [component, part] = name.split('.')
      const value = (cerberus as Record<string, any>)[component]
      return !value || !(part in value)
    })
    expect(missing).toEqual([])
  })

  test('the Tag table lists the palettes of each recipe', () => {
    const row = (kind: string) =>
      new RegExp(`^\\| ${kind} .*$`, 'm').exec(FACTS)?.[0].split('|') ?? []
    const palettes = (kind: string) =>
      [...(row(kind)[3] ?? '').matchAll(/`(\w+)`/g)].map(([, p]) => p).sort()
    expect(palettes('closable')).toEqual(
      [...closableTag.variantMap.palette].sort(),
    )
    expect(palettes('filled')).toEqual([...tag.variantMap.palette].sort())
    expect(palettes('gradient')).toEqual([])
    expect('palette' in gradientTag.variantMap).toBe(false)
    // Filled is what a gradient tag is, so outlined is the only usage to set
    expect(gradientTag.variantMap.usage).toEqual(['outlined'])
    expect(FACTS).toContain('A gradient tag is filled with its gradient')
    expect(ALL).not.toMatch(/palette="?action"?\b/)
  })

  test('every type it names is in the type test', () => {
    const names = new Set(
      [...FACTS.matchAll(/`(\w+(?:Props|Variant))(?:\[[^\]]*\])?`/g)].map(
        ([, name]) => name,
      ),
    )
    expect(names.size).toBeGreaterThan(5)
    expect([...names].filter((name) => !TYPES.includes(name))).toEqual([])
  })
})

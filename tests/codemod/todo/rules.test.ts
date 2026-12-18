/**
 * Rule ids are the contract the agent skill batches flags on. Every
 * `context.flag` call must pass one, every id must be a unique kebab-case
 * name that a transform raises and a fixture shows, and none may change
 * meaning (that part is review's job: never rename or reuse an id).
 */
import {
  RULES,
  RULE_ID,
  TRANSFORMS,
  UNKNOWN_RULE,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import jscodeshift from 'jscodeshift'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const SRC = path.resolve(import.meta.dir, '../../../packages/codemod/src')
const FIXTURES = path.resolve(import.meta.dir, '..')
const IDS = Object.keys(RULES)
const j = jscodeshift.withParser('tsx')

/** Every file under a folder, relative to it. */
const walk = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' }).map((file) =>
    file.split(path.sep).join('/'),
  )

const sources = walk(SRC)
  .filter((file) => /\.tsx?$/.test(file) && file !== 'rules.ts')
  .map((file) => ({
    file,
    root: j(readFileSync(path.join(SRC, file), 'utf8')),
  }))

const isString = (node: any) =>
  node?.type === 'StringLiteral' ||
  (node?.type === 'Literal' && typeof node.value === 'string')

/** The rule ids a `rule` argument can be: literals, through `a ? 'x' : 'y'`. */
function literalRules(node: any): string[] | null {
  if (isString(node)) return [node.value]
  if (node.type === 'ConditionalExpression') {
    const a = literalRules(node.consequent)
    const b = literalRules(node.alternate)
    return a && b ? [...a, ...b] : null
  }
  return null
}

describe('rule ids', () => {
  test('are kebab-case, and none is the id for unknown rules', () => {
    expect(IDS.filter((id) => !RULE_ID.test(id))).toEqual([])
    expect(IDS).not.toContain(UNKNOWN_RULE)
    expect(RULE_ID.test(UNKNOWN_RULE)).toBe(true)
  })

  test('are each written once, for one case', () => {
    // An object literal keeps the last of two equal keys without a word
    const keys = [
      ...readFileSync(path.join(SRC, 'rules.ts'), 'utf8').matchAll(
        /^ {2}'([^']+)': \{$/gm,
      ),
    ].map(([, id]) => id)
    expect(keys).toEqual(IDS)
    const summaries = Object.values(RULES).map((rule) => rule.summary)
    expect(new Set(summaries).size).toBe(summaries.length)
  })

  test('belong to a transform of the CLI', () => {
    for (const rule of Object.values(RULES)) {
      expect(TRANSFORMS.has(rule.transform)).toBe(true)
    }
  })

  test('every context.flag call passes a rule id', () => {
    const calls: string[] = []
    for (const { file, root } of sources) {
      root
        .find(j.CallExpression, {
          callee: { type: 'MemberExpression', property: { name: 'flag' } },
        })
        .forEach((p: any) => {
          const where = `${file}:${p.node.loc.start.line}`
          calls.push(where)
          const args = p.node.arguments
          expect([where, args.length]).toEqual([where, 4])
          const rules = literalRules(args[1])
          // Not a literal: the rule comes from a table (`target.rule`) or
          // a helper's typed parameter (`rule`), whose callers pass literals
          if (rules === null) {
            const name = args[1].property?.name ?? args[1].name
            expect([where, name]).toEqual([where, 'rule'])
            return
          }
          expect([where, rules.filter((rule) => !IDS.includes(rule))]).toEqual([
            where,
            [],
          ])
        })
    }
    expect(calls.length).toBeGreaterThan(30)
  })

  test('every rule id is raised somewhere', () => {
    const used = new Set<string>()
    for (const { root } of sources) {
      root.find(j.Node).forEach((p: any) => {
        if (isString(p.node) && Object.hasOwn(RULES, p.node.value)) {
          used.add(p.node.value)
        }
      })
    }
    expect(IDS.filter((id) => !used.has(id))).toEqual([])
  })

  test('every rule id has a fixture that shows it', () => {
    const shown = new Map<string, string>()
    for (const file of walk(FIXTURES).filter((f) =>
      f.endsWith('.flags.json'),
    )) {
      const lines: string[] = JSON.parse(
        readFileSync(path.join(FIXTURES, file), 'utf8'),
      )
      for (const line of lines) {
        const rule = /^\d+ ([^:]+): /.exec(line)?.[1]
        expect([file, line, rule]).not.toEqual([file, line, undefined])
        if (rule && !shown.has(rule)) shown.set(rule, file)
      }
    }
    expect(IDS.filter((id) => !shown.has(id))).toEqual([])
    // Only the legacy fixture shows comments from before rule ids
    expect(
      [...shown.keys()].filter((rule) => !Object.hasOwn(RULES, rule)),
    ).toEqual([UNKNOWN_RULE])
  })
})

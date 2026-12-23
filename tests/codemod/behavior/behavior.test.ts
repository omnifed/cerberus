/**
 * `.agents/codemod-behavior.md` is what the codemod does today: agents read it
 * instead of guessing from the rules.
 */
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import V1 from '../data/v1.9.0-exports.json'
import { markdown, results } from './behavior'
import { APP_SAMPLES, COMPONENT_SAMPLES } from './samples'

const FILE = path.resolve(
  import.meta.dir,
  '../../../.agents/codemod-behavior.md',
)

describe('the codemod behavior list', () => {
  test('is up to date (CODEMOD_RECORD=1 updates it)', () => {
    if (process.env.CODEMOD_RECORD) writeFileSync(FILE, markdown())
    expect(existsSync(FILE) && readFileSync(FILE, 'utf8')).toBe(markdown())
  })

  test('uses names v1 exported', () => {
    const names = Object.values(COMPONENT_SAMPLES)
      .flat()
      .flatMap((sample) => sample.imports?.split(', ') ?? [])
    expect(names.length).toBeGreaterThan(100)
    expect(names.filter((name) => !(name in V1.exports))).toEqual([])
  })

  test('names each sample once per section', () => {
    for (const list of Object.values({
      ...APP_SAMPLES,
      ...COMPONENT_SAMPLES,
    })) {
      const names = list.map((sample) => sample.when)
      expect(new Set(names).size).toBe(names.length)
    }
  })

  test('a sample with an issue has no TODO: when it gets one, drop the issue', () => {
    const { app, components } = results()
    const fixed = [...app, ...components]
      .flatMap(([, list]) => list)
      .filter(({ flags, sample }) => sample.issue && flags.length)
    expect(fixed.map(({ sample }) => sample.when)).toEqual([])
  })
})

describe('the codemod playbook', () => {
  test('names files that exist', () => {
    const root = path.resolve(import.meta.dir, '../../..')
    const guide = readFileSync(path.join(root, '.agents/codemod.md'), 'utf8')
    const files = [
      ...guide.matchAll(/`((?:packages|tests|docs)\/[\w./-]+)`/g),
    ].map(([, file]) => file)
    expect(files.length).toBeGreaterThan(8)
    expect(files.filter((file) => !existsSync(path.join(root, file)))).toEqual(
      [],
    )
  })
})

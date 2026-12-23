/**
 * Every guide link the codemod writes points at a section of the migration
 * guide, so a renamed one fails here and not in someone's TODO.
 */
import {
  GUIDE_SUBSECTIONS,
  GUIDE_URL,
  TRANSFORMS,
  findTodos,
  guide,
  guideSection,
  nextSteps,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { GUIDE, ids as sectionIds, sections as pageSections } from './pages'

const CODEMOD = path.resolve(import.meta.dir, '..')

function fixtureUrls() {
  const urls = new Set<string>()
  for (const dir of readdirSync(CODEMOD, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    for (const file of readdirSync(path.join(CODEMOD, dir.name))) {
      if (!/\.output\.\w+$/.test(file)) continue
      const source = readFileSync(path.join(CODEMOD, dir.name, file), 'utf8')
      for (const todo of findTodos(source)) urls.add(todo.url)
    }
  }
  return urls
}

describe('guide links', () => {
  const ids = sectionIds(GUIDE)

  test('reads the sections', () => {
    expect(ids.has('5-component-namespaces')).toBe(true)
    expect(ids.has('text-is-deprecated')).toBe(true)
  })

  test('every transform section is on the page', () => {
    const sections = [...TRANSFORMS.values()].flatMap((t) => t.sections ?? [])
    expect(sections.length).toBeGreaterThan(0)
    expect(sections.filter((id) => !ids.has(id))).toEqual([])
  })

  test('every next step and fixture TODO links to a section', () => {
    // The agent step links to the codemod page (codemod-page.test.ts)
    const urls = [
      ...nextSteps({ dryRun: true }),
      ...nextSteps({ dryRun: false }),
    ]
      .filter((step) => step.id !== 'agent')
      .map((step) => step.url)
      .concat([...fixtureUrls()])
    const broken = urls.filter(
      (url) => !url.startsWith(`${GUIDE_URL}#`) || !ids.has(url.split('#')[1]),
    )
    expect(broken).toEqual([])
  })

  test('every fixture TODO belongs to a transform section', () => {
    const owned = new Set(
      [...TRANSFORMS.values()].flatMap((t) => t.sections ?? []),
    )
    const orphans = [...fixtureUrls()]
      .map((url) => url.split('#')[1])
      .filter((id) => !owned.has(id))
    expect(orphans).toEqual([])
  })

  test('every link has a short label that names its section', () => {
    // A component's own section isn't in a step: its label is the step that
    // explains the change
    const steps = new Map(pageSections(GUIDE).map(({ id, step }) => [id, step]))
    for (const [anchor, number] of Object.entries(GUIDE_SUBSECTIONS)) {
      expect(steps.has(anchor)).toBe(true)
      expect([anchor, steps.get(anchor) ?? number]).toEqual([anchor, number])
    }
    const urls = [
      ...[...TRANSFORMS.values()].flatMap((t) => (t.sections ?? []).map(guide)),
      ...nextSteps({ dryRun: true }).map((step) => step.url),
      ...fixtureUrls(),
    ]
    for (const url of urls) {
      const anchor = url.split('#')[1]
      const number = steps.get(anchor) ?? GUIDE_SUBSECTIONS[anchor]
      expect([anchor, guideSection(url)]).toEqual([
        anchor,
        number ? `§${number}` : anchor,
      ])
    }
    expect(guideSection(guide('checklist'))).toBe('checklist')
    expect(guideSection(GUIDE_URL)).toBe('')
  })
})

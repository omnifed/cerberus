/**
 * Every guide link the codemod writes points at a heading that exists in the
 * migration guide, so a renamed heading fails here and not in someone's TODO.
 */
import {
  GUIDE_URL,
  TRANSFORMS,
  findTodos,
  nextSteps,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const GUIDE = path.resolve(
  import.meta.dir,
  '../../../docs/content/docs/get-started/migrating-to-v2.mdx',
)
const CODEMOD = path.resolve(import.meta.dir, '..')

/** The heading ids the docs site generates (GitHub-style slugs). */
function headingIds(mdx: string) {
  return new Set(
    [...mdx.matchAll(/^#{2,6} (.+)$/gm)].map(([, title]) =>
      title
        .toLowerCase()
        .replace(/[^\p{L}\p{N} _-]/gu, '')
        .replaceAll(' ', '-'),
    ),
  )
}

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
  const ids = headingIds(readFileSync(GUIDE, 'utf8'))

  test('reads the headings', () => {
    expect(ids.has('5-component-namespaces')).toBe(true)
    expect(ids.has('text-is-deprecated')).toBe(true)
  })

  test('every transform section is a heading', () => {
    const sections = [...TRANSFORMS.values()].flatMap((t) => t.sections ?? [])
    expect(sections.length).toBeGreaterThan(0)
    expect(sections.filter((id) => !ids.has(id))).toEqual([])
  })

  test('every next step and fixture TODO links to a heading', () => {
    const urls = [
      ...nextSteps({ dryRun: true }),
      ...nextSteps({ dryRun: false }),
    ]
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
})

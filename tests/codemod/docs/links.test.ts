/**
 * Links to sections of the migration and codemod pages keep working. Released
 * codemods write them into people's code, and a browser never tells the site
 * which section it wanted, so a broken one can't be redirected.
 */
import { describe, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import rules from '../../../docs/data/migration/rules.json'
import { MIGRATION_STEPS } from '../../../docs/data/migration/steps'
import { CODEMOD_PAGE, GUIDE, ids, sections } from './pages'
import published from './published-sections.json'

const ROOT = path.resolve(import.meta.dir, '../../..')
const PAGES = { 'migrating-to-v2': GUIDE, codemod: CODEMOD_PAGE }

/** The sections of a page that a file in the repo links to. */
function linkedFromRepo(page: string): string[] {
  const links = execFileSync(
    'git',
    [
      'grep',
      '--untracked',
      '-hoE',
      `/docs/get-started/${page}#[a-z0-9-]+`,
      '--',
      ':!tests',
      ':!**/CHANGELOG.md',
    ],
    { cwd: ROOT, encoding: 'utf8' },
  )
  return [...new Set(links.trim().split('\n'))].map(
    (link) => link.split('#')[1],
  )
}

describe.each(Object.entries(PAGES))('links to %s', (name, mdx) => {
  const known = ids(mdx)
  const missing = (links: string[]) => links.filter((id) => !known.has(id))

  test('every section it ever had still opens', () => {
    expect(missing(published[name as keyof typeof published])).toEqual([])
  })

  test('every link in the repo opens a section', () => {
    const links = linkedFromRepo(name)
    expect(links.length).toBeGreaterThan(0)
    expect(missing(links)).toEqual([])
  })

  test('every link on the page itself opens a section', () => {
    const links = [...mdx.matchAll(/\]\(#([\w-]+)\)/g)].map(([, id]) => id)
    expect(missing(links)).toEqual([])
  })

  test('no two sections share an id', () => {
    const all = sections(mdx).map(({ id }) => id)
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([])
  })
})

test('the steps and the TODO reference link to sections of the guide', () => {
  const known = ids(GUIDE)
  const links = [
    ...MIGRATION_STEPS.map(({ id }) => id),
    ...rules.map(({ section }) => section),
  ]
  expect(links.filter((id) => !known.has(id))).toEqual([])
})

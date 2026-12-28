/**
 * Agents read the 2.1 post as Markdown (`/llms/blog/cerberus-v2-1-release.txt`),
 * so everything its visuals show has to be in the text, and the code has to run.
 */
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { DIAGRAMS, WAYS_TO_FINISH } from '../../docs/data/migration/parts'
import { TOUR_STEPS } from '../../docs/data/migration/tour'
import { replaceHeadingBadges } from '../../docs/lib/heading-ids'
import { migrationMarkdown } from '../../docs/utils/migration-markdown'

const DOCS = path.resolve(import.meta.dir, '../../docs')
const read = (file: string) => readFileSync(path.join(DOCS, file), 'utf8')
const POST = read('content/blog/v2-1-release.mdx')
const markdown = migrationMarkdown(POST)

/** The text without code blocks, which hold JSX on purpose. */
const prose = (mdx: string) => mdx.replace(/^```[\s\S]*?^```$/gm, '')

const ids = (mdx: string) =>
  new Set(
    [
      ...prose(replaceHeadingBadges(mdx)).matchAll(
        /^#{2,4} (.+)$|\bid="([^"]+)"/gm,
      ),
    ].map(
      ([, title, id]) =>
        id ??
        title
          .toLowerCase()
          .replace(/[^\p{L}\p{N} _-]/gu, '')
          .replaceAll(' ', '-'),
    ),
  )

describe('the 2.1 post', () => {
  test('leaves no widget but its demos, which the route writes out as code', () => {
    const tags = prose(markdown).match(/^<\/?[A-Z]\w*.*$/gm) ?? []
    expect(tags.length).toBe(2)
    for (const tag of tags) {
      const [, folder, demo] =
        /^<Example path="([^"]+)" demo="([^"]+)" \/>$/.exec(tag) ?? []
      expect([tag, Boolean(folder)]).toEqual([tag, true])
      expect(
        existsSync(path.join(DOCS, 'examples', folder, `${demo}.demo.tsx`)),
      ).toBe(true)
    }
  })

  test('keeps what the tour, cards and diagrams say', () => {
    for (const step of TOUR_STEPS) {
      expect(markdown).toContain(`**${step.title}.** ${step.text} ${step.note}`)
    }
    for (const way of WAYS_TO_FINISH) {
      expect(markdown).toContain(way.steps.join(' '))
    }
    for (const name of ['server', 'nested'] as const) {
      for (const { label, caption } of Object.values(DIAGRAMS[name])) {
        expect(markdown).toContain(`- **${label}:** ${caption}`)
      }
    }
  })

  test('links to pages and sections that exist', () => {
    const links = [...prose(POST).matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1])
    expect(links.length).toBeGreaterThan(10)
    for (const link of links.filter((l) => !l.startsWith('https:'))) {
      const [page, id] = link.split('#')
      const file = page ? `content${page}.mdx` : 'content/blog/v2-1-release.mdx'
      expect([link, existsSync(path.join(DOCS, file))]).toEqual([link, true])
      if (id) expect([link, ids(read(file)).has(id)]).toEqual([link, true])
    }
  })
})

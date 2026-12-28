/**
 * Agents read the 2.1 post as Markdown (`/llms/blog/cerberus-v2-1-release.txt`),
 * so everything its visuals show has to be in the text, and the code has to run.
 */
import { describe, expect, spyOn, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { DIAGRAMS, WAYS_TO_FINISH } from '../../docs/data/migration/parts'
import { TOUR_STEPS } from '../../docs/data/migration/tour'
import { replaceHeadingBadges } from '../../docs/lib/heading-ids'
import { processMdx } from '../../docs/utils/process-mdx'

const DOCS = path.resolve(import.meta.dir, '../../docs')
const read = (file: string) => readFileSync(path.join(DOCS, file), 'utf8')
const POST = read('content/blog/v2-1-release.mdx')

// The route runs in `docs/`, and reads the demos from there.
const cwd = spyOn(process, 'cwd').mockReturnValue(DOCS)
const markdown = await processMdx(POST)
cwd.mockRestore()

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
  test('leaves no widget or spacing tag', () => {
    expect(prose(markdown).match(/^<.*$/gm) ?? []).toEqual([])
  })

  test('writes the demos out as code, and the note as text', () => {
    const demos = [...POST.matchAll(/<Example path="([^"]+)" demo="([^"]+)"/g)]
    expect(demos.length).toBe(2)
    for (const [, folder, demo] of demos) {
      const code = read(`examples/${folder}/${demo}.demo.tsx`)
      expect(markdown).toContain(code)
    }
    expect(markdown).toContain('> **Note:** The codemod is a visual')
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

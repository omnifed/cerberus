/** Reads the migration and codemod pages the way the docs site does. */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { replaceHeadingBadges } from '../../../docs/lib/heading-ids'

const PAGES = path.resolve(
  import.meta.dir,
  '../../../docs/content/docs/get-started',
)

export const GUIDE = readFileSync(
  path.join(PAGES, 'migrating-to-v2.mdx'),
  'utf8',
)
export const CODEMOD_PAGE = readFileSync(
  path.join(PAGES, 'codemod.mdx'),
  'utf8',
)

/** The id the site gives a heading (GitHub-style slugs). */
const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replaceAll(' ', '-')

export interface Section {
  id: string
  /** The numbered step it's in. */
  step?: number
}

/** Everything on a page a link can point at: headings and `id`s. */
export function sections(mdx: string): Section[] {
  const found: Section[] = []
  let step: number | undefined
  // Code blocks can hold comments and ids that aren't the page's
  const text = replaceHeadingBadges(mdx).replace(
    /^\s*```[\s\S]*?^\s*```$/gm,
    '',
  )
  for (const line of text.split('\n')) {
    const [, hashes, title] = /^(#{2,6}) (.+)$/.exec(line) ?? []
    if (hashes === '##') step = undefined
    if (hashes === '###')
      step = Number(/^(\d+)\./.exec(title)?.[1]) || undefined
    if (title) found.push({ id: slug(title), step })
    const [, id] = /^<\w+ (?:.* )?id="([^"]+)"/.exec(line) ?? []
    if (id) found.push({ id, step })
  }
  return found
}

export const ids = (mdx: string) => new Set(sections(mdx).map(({ id }) => id))

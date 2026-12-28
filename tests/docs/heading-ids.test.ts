/** A feature badge in a heading leaves the section's id alone. */
import { describe, expect, test } from 'bun:test'
import {
  rehypeHeadingIds,
  replaceHeadingBadges,
} from '../../docs/lib/heading-ids'

const text = (value: string) => ({ type: 'text', value })
const badge = { type: 'mdxJsxTextElement', name: 'FeatureBadge', children: [] }
const heading = (tagName: string, ...children: object[]) => ({
  type: 'element',
  tagName,
  properties: {} as { id?: string },
  children,
})

/** The ids the site gives these headings. */
function idsOf(...headings: Array<ReturnType<typeof heading>>) {
  rehypeHeadingIds()({ type: 'root', children: headings } as never)
  return headings.map(({ properties }) => properties.id)
}

describe('rehypeHeadingIds', () => {
  test('a badge adds nothing to the id, and keeps its space', () => {
    const title = text('Run the codemod ')
    expect(idsOf(heading('h2', title, badge))).toEqual(['run-the-codemod'])
    expect(title.value).toBe('Run the codemod ')
  })

  test('counts a title with a badge as the same title without', () => {
    expect(
      idsOf(
        heading('h3', text('Unstyled '), badge),
        heading('h3', text('Unstyled')),
      ),
    ).toEqual(['unstyled', 'unstyled-1'])
  })

  test('a title that ends in code or a key keeps every word', () => {
    const code = { ...heading('code', text('since')) }
    const key = {
      type: 'mdxJsxTextElement',
      name: 'Kbd',
      children: [text('S')],
    }
    expect(
      idsOf(
        heading('h2', text('Use '), code, text(' '), badge),
        heading('h2', text('Press '), key),
      ),
    ).toEqual(['use-since', 'press-s'])
  })
})

test('replaceHeadingBadges only changes headings', () => {
  const line = 'New <FeatureBadge since="2.1.0" />'
  expect(replaceHeadingBadges(`## ${line}\n\n${line}`)).toBe(
    `## New\n\n${line}`,
  )
  expect(replaceHeadingBadges(`## ${line}`, (since) => ` (${since})`)).toBe(
    '## New (2.1.0)',
  )
})

/**
 * A `<FeatureBadge>` in a heading says when it was released. It isn't part of
 * the title, so it leaves the section's id alone: people and released
 * codemods link to it.
 */
import rehypeSlug from 'rehype-slug'
import { visit } from 'unist-util-visit'

const HEADING_BADGE =
  /^(#{1,6} .*?)[ \t]*<FeatureBadge since="([^"]+)" \/>[ \t]*$/gm

/** The source with each heading's badge replaced, by default with nothing. */
export const replaceHeadingBadges = (
  mdx: string,
  replacement: (since: string) => string = () => '',
): string =>
  mdx.replace(
    HEADING_BADGE,
    (_, heading, since) => heading + replacement(since),
  )

type AddIds = ReturnType<typeof rehypeSlug>

/** `rehype-slug`, without the hyphen it makes of the space before a badge. */
export function rehypeHeadingIds(): AddIds {
  const addIds = rehypeSlug()
  return (tree) => {
    const restore: Array<() => void> = []
    visit(tree, 'element', (node) => {
      if (!/^h[1-6]$/.test(node.tagName)) return
      const title = node.children.findLast(
        (child) => !('name' in child && child.name === 'FeatureBadge'),
      )
      if (title?.type !== 'text') return
      const { value } = title
      title.value = value.trimEnd()
      restore.push(() => {
        title.value = value
      })
    })
    addIds(tree)
    for (const undo of restore) undo()
  }
}

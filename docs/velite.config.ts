import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationWordHighlight,
  transformerRenderIndentGuides,
  transformerNotationFocus,
  transformerNotationErrorLevel,
} from '@shikijs/transformers'
import rehypePrettyCode from 'rehype-pretty-code'
import { defineConfig, s } from 'velite'
import { rehypeHeadingIds, replaceHeadingBadges } from './lib/heading-ids'
import { cerbyTheme } from './lib/shiki'
import { transformerDiffLines } from './lib/shiki-diff'
import { getFeatureLifecycle } from './lib/versions'

export default defineConfig({
  root: 'content',

  output: {
    data: '.velite',
    assets: 'public/static',
    base: '/static/',
    clean: true,
  },

  collections: {
    blog: {
      name: 'Post',
      pattern: 'blog/*.mdx',
      schema: s.object({
        title: s.string().max(99),
        description: s.string(),
        author: s.string(),
        date: s.isodate(),
        slug: s.string(),
        category: s.string(),
        // A quoted release version ('1.10'), so it keeps its trailing zeros
        version: s.string().regex(/^\d+\.\d+(\.\d+)?$/),
        timeToRead: s.number(),
        tag: s.string(),
        code: s.mdx(),
        raw: s.raw(), // for llms routes
      }),
    },
    docs: {
      name: 'Doc',
      pattern: 'docs/**/*.mdx',
      schema: s
        .object({
          title: s.string().max(99),
          description: s.string().optional(),
          npm: s.string().optional(),
          source: s.string().optional(),
          recipe: s.string().optional(),
          ark: s.string().optional(),
          panda: s.string().optional(),
          package: s.string().optional(),
          jsr: s.string().optional(),
          // Velite returns the relative path (e.g., 'docs/components/button')
          path: s.path(),
          // Velite automatically parses headings to generate a TOC array
          toc: s
            .raw()
            .transform((mdx) => replaceHeadingBadges(mdx))
            .pipe(s.toc()),
          group: s.string(),
          order: s.number().default(999),
          since: s.string().optional(),
          code: s.mdx(),
          raw: s.raw(), // for llms routes
        })
        .transform((data) => {
          // Transforms "docs/components/button" -> "components/button"
          const slugAsParams = data.path.replace(/^docs\//, '')
          const [category, slug] = slugAsParams.split('/')

          // Pre-calculate the page-level badge state during the SSG build
          const badgeState = data.since ? getFeatureLifecycle(data.since) : null

          return {
            ...data,
            category, // e.g., 'components'
            slug, // e.g., 'button'
            slugAsParams,
            badgeState,
          }
        }),
    },
  },

  mdx: {
    rehypePlugins: [
      rehypeHeadingIds,
      [
        rehypePrettyCode,
        {
          theme: cerbyTheme,
          transformers: [
            transformerDiffLines(),
            transformerNotationDiff(),
            transformerNotationWordHighlight(),
            transformerMetaHighlight(),
            transformerRenderIndentGuides(),
            transformerNotationFocus(),
            transformerNotationErrorLevel(),
          ],
        },
      ],
    ],
  },
})

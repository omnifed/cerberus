import { getShikiOptions } from '@/lib/shiki'
import { transformerDiffLines } from '@/lib/shiki-diff'
import { css } from '@/styled-system/css'
import { cerberus } from '@cerberus-design/react'
import { codeToHtml } from 'shiki'
import { codeFigure } from '../mdx-code'

interface CodeProps {
  source: string
  lang: string
  title?: string
  /** Lines start with `- `, `+ ` or two spaces. */
  diff?: boolean
}

/** A code block for a widget, with the look of the ones in the page's text. */
export async function Code(props: CodeProps) {
  const html = await codeToHtml(props.source, {
    ...getShikiOptions(props.lang),
    transformers: props.diff ? [transformerDiffLines({ always: true })] : [],
  })

  return (
    <figure className={css(codeFigure, { mb: '0', w: 'full' })}>
      {props.title && (
        <figcaption data-rehype-pretty-code-title="">{props.title}</figcaption>
      )}
      <cerberus.div
        css={{ '& pre': { overflowX: 'auto' } }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  )
}

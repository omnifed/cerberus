import { css, cx } from '@/styled-system/css'
import { PropsWithChildren } from 'react'

export const codeFigure = css.raw({
  border: '1px solid',
  borderColor: 'page.border.initial/30',
  // Match the paragraph spacing so text after a code block isn't cramped
  mb: 'lg',
  pos: 'relative',
  overflow: 'hidden',
  rounded: 'lg',
  // Diffs (`transformerDiffLines`): the sign sits in the margin
  '& code:has([data-diff])': {
    display: 'grid',
    minW: 'max-content',
    px: '0',
  },
  '& [data-diff]': {
    display: 'block',
    minH: '1lh',
    pe: 'lg',
    pos: 'relative',
    ps: '2.375rem',
  },
  '& [data-diff]::before': {
    insetInlineStart: '1.125rem',
    pos: 'absolute',
  },
  '& [data-diff=add]': {
    bgColor: 'success.bg.initial/11',
    _before: { color: 'success.text.100', content: '"+"' },
  },
  '& [data-diff=remove]': {
    bgColor: 'danger.bg.initial/9',
    _before: { color: 'danger.text.100', content: '"\\2212"' },
  },
  '& [data-diff-label]': { srOnly: true },
})

export const mdxCode = {
  // rehype-pretty-code wraps pre in a figure
  figure: (props: PropsWithChildren<object>) => (
    <figure
      data-rehype-pretty-code-figure
      className={css(codeFigure)}
      {...props}
    >
      {props.children}
    </figure>
  ),

  pre: (props: PropsWithChildren<object>) => (
    <pre
      className={cx('shiki css-variables', css({ overflowX: 'auto' }))}
      {...props}
    />
  ),
}

import { css, cx } from '@/styled-system/css'
import { PropsWithChildren } from 'react'

export const mdxCode = {
  // rehype-pretty-code wraps pre in a figure
  figure: (props: PropsWithChildren<object>) => (
    <figure
      data-rehype-pretty-code-figure
      className={css({
        border: '1px solid',
        borderColor: 'page.border.initial/30',
        // Match the paragraph spacing so text after a code block isn't cramped
        mb: 'lg',
        pos: 'relative',
        overflow: 'hidden',
        rounded: 'lg',
      })}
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

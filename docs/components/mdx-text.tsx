import { css } from '@/styled-system/css'
import { cerberus } from '@cerberus-design/react'
import { PropsWithChildren } from 'react'
import { headingInlineCode, inlineCode } from './mdx-inline-code'

// Inline code in headings, but not code in a code block
const headingCode = css({ '& :not(pre) > code:not(.code)': headingInlineCode })
const paragraphCode = css({ '& > code:not(.code)': inlineCode })

export const mdxText = {
  h1: (props: PropsWithChildren<object>) => (
    <cerberus.h1
      color="page.text.initial"
      mt="lg"
      py="lg"
      textStyle="heading-lg"
      className={headingCode}
      {...props}
    />
  ),
  h2: (props: PropsWithChildren<object>) => (
    <cerberus.h2
      color="page.text.initial"
      mt="lg"
      py="lg"
      textStyle="heading-md"
      className={headingCode}
      {...props}
    />
  ),
  h3: (props: PropsWithChildren<object>) => (
    <cerberus.h3
      mt="lg"
      py="lg"
      textStyle="heading-sm"
      className={headingCode}
      css={{
        '& :is(a > code)': {
          backgroundColor: 'var(--shiki-background)',
          borderRadius: '4px',
          color: 'var(--shiki-token-keyword)',
          fontVariationSettings: "'slnt' -3, 'CASL' 1, 'CRSV' 0, 'MONO' 0",
          letterSpacing: 'initial!',
          paddingInline: '0.3rem',
          paddingBlock: '0.2rem',
          textStyle: 'mono-sm',
        },
      }}
      {...props}
    />
  ),
  h4: (props: PropsWithChildren<object>) => (
    <cerberus.h4
      mt="md"
      py="md"
      textStyle="heading-xs"
      className={headingCode}
      {...props}
    />
  ),
  h5: (props: PropsWithChildren<object>) => (
    <cerberus.h5
      mt="sm"
      py="sm"
      textStyle="heading-2xs"
      className={headingCode}
      {...props}
    />
  ),
  h6: (props: PropsWithChildren<object>) => (
    <cerberus.h6
      mt="sm"
      py="sm"
      textStyle="heading-2xs"
      className={headingCode}
      {...props}
    />
  ),

  p: (props: PropsWithChildren<object>) => (
    <cerberus.p
      color="page.text.100"
      lineHeight="165%"
      pb="lg"
      textStyle="body-md"
      className={paragraphCode}
      {...props}
    />
  ),

  small: (props: PropsWithChildren<object>) => (
    <cerberus.small textStyle="body-xs" {...props} />
  ),

  a: (props: PropsWithChildren<object>) => (
    <cerberus.a
      display="inline-block"
      rounded="sm"
      textStyle="link"
      _hover={{
        color: 'action.navigation.hover',
        textDecoration: 'underline',
      }}
      _focusVisible={{
        boxShadow: 'none',
        outline: '3px solid',
        outlineColor: 'action.border.focus',
        outlineOffset: '2px',
      }}
      {...props}
    />
  ),
}

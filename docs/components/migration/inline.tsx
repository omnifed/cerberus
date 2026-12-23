import { css } from '@/styled-system/css'
import { cerberus } from '@cerberus-design/react'
import { Fragment } from 'react'

const TOKENS = /(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/

const code = css({
  color: 'success.text.100',
  fontFamily: 'mono',
  fontSize: '0.92em',
  overflowWrap: 'anywhere',
})

interface InlineProps {
  /** Text with Markdown code, links and bold. */
  children: string
}

/** Renders the inline Markdown in the pages' data. */
export function Inline(props: InlineProps) {
  return props.children.split(TOKENS).map((part, i) => {
    if (part.startsWith('`')) {
      return (
        <code className={code} key={i}>
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link) {
      return (
        <TextLink href={link[2]} key={i}>
          {link[1]}
        </TextLink>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function TextLink(props: { href: string; children: string }) {
  return (
    <cerberus.a
      color="action.navigation.initial"
      href={props.href}
      rounded="xs"
      textDecoration="underline"
      textUnderlineOffset="0.2em"
      _focusVisible={{
        outline: '3px solid',
        outlineColor: 'action.border.focus',
        outlineOffset: '2px',
      }}
    >
      {props.children}
    </cerberus.a>
  )
}

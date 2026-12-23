import { WHO, type Who } from '@/data/migration/steps'
import { css, cx } from '@/styled-system/css'
import { HStack } from '@/styled-system/jsx'
import { cerberus } from '@cerberus-design/react'
import type { ReactNode } from 'react'

// A filled, a half and an open dot, so it isn't only color
const dot = css({
  border: '2px solid',
  borderColor: 'currentColor',
  display: 'inline-block',
  flexShrink: '0',
  h: '2.5',
  rounded: 'full',
  w: '2.5',
  '&[data-who=codemod]': {
    bgColor: 'currentColor',
    color: 'success.text.100',
  },
  '&[data-who=both]': {
    backgroundImage:
      'linear-gradient(90deg, currentColor 50%, transparent 50%)',
    color: 'warning.text.100',
  },
  '&[data-who=you]': { color: 'info.text.100' },
})

export function WhoDot(props: { who: Who; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(dot, props.className)}
      data-who={props.who}
    />
  )
}

export function WhoLabel(props: { who: Who; children?: ReactNode }) {
  return (
    <HStack
      color="page.text.initial"
      display="inline-flex"
      gap="sm"
      textStyle="body-sm"
    >
      <WhoDot who={props.who} />
      {props.children ?? WHO[props.who]}
    </HStack>
  )
}

/** The heading over a list in a component's changes. */
export function By(props: { who: Who; children: ReactNode }) {
  return (
    <cerberus.p
      alignItems="center"
      color="page.text.initial"
      display="flex"
      fontSize="sm"
      fontWeight="600"
      gap="sm"
      pb="sm"
      pt="xs"
    >
      <WhoDot who={props.who} />
      {props.children}
    </cerberus.p>
  )
}

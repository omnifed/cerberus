import { css, cx } from '@/styled-system/css'
import { ChevronDown } from '@carbon/icons-react'
import type { PropsWithChildren, ReactNode } from 'react'
import { Inline } from './inline'

/**
 * Native `details`, so find in page and section links open them, they work
 * before the page's scripts load, and their text is always in the HTML.
 */
export const detailsStyles = css({
  borderTopStyle: 'solid',
  borderTopWidth: '1px',
  borderColor: 'page.border.initial!',
  scrollMarginTop: 'md',
  // The last one showing closes its group
  '&:not(:has(+ details)), &:has(+ details[hidden]):not(:has(~ details:not([hidden])))':
    { borderBottomStyle: 'solid', borderBottomWidth: '1px' },
  '&:not(:has(+ details)):not(:last-child)': { mb: 'lg' },
})

const summaryStyles = css({
  alignItems: 'center',
  color: 'page.text.initial',
  cursor: 'pointer',
  display: 'flex',
  fontSize: '0.9375rem',
  gap: 'md',
  justifyContent: 'space-between',
  listStyle: 'none',
  minH: '12',
  py: 'sm',
  rounded: 'sm',
  '&::-webkit-details-marker': { display: 'none' },
  _hover: { color: 'action.navigation.initial' },
  _focusVisible: {
    outline: '3px solid',
    outlineColor: 'action.border.focus',
    outlineOffset: '2px',
  },
  '& > svg': { flexShrink: '0' },
  '&:is([open] > summary) > svg': { rotate: '180deg' },
  _motionSafe: {
    '& > svg': { transitionDuration: 'fast', transitionProperty: 'rotate' },
  },
})

const bodyStyles = css({ pb: 'xs', pt: 'xs' })

export function Summary(props: { children: ReactNode; className?: string }) {
  return (
    <summary className={cx(summaryStyles, props.className)}>
      {props.children}
      <ChevronDown />
    </summary>
  )
}

interface DetailsProps {
  id?: string
  title: string
}

/** More detail that opens in place. */
export function Details(props: PropsWithChildren<DetailsProps>) {
  return (
    <details className={detailsStyles} id={props.id}>
      <Summary>
        <span>
          <Inline>{props.title}</Inline>
        </span>
      </Summary>
      <div className={bodyStyles}>{props.children}</div>
    </details>
  )
}

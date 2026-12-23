import { css, cx } from '@/styled-system/css'
import { Checkmark } from '@carbon/icons-react'

const marker = css({
  bgColor: 'page.surface.initial',
  border: '1.5px solid',
  borderColor: 'page.border.200',
  color: 'page.text.200',
  display: 'grid',
  flexShrink: '0',
  fontSize: '0.8125rem',
  fontVariantNumeric: 'tabular-nums',
  fontWeight: '600',
  h: '7',
  placeItems: 'center',
  rounded: 'full',
  w: '7',
  '&[data-done]': {
    bgColor: 'action.bg.initial',
    borderColor: 'action.bg.initial',
    color: 'action.text.initial',
  },
})

interface StepMarkerProps {
  number: number
  done: boolean
  className?: string
}

/** A step's number, or a check once it's done. Decoration: say it in words. */
export function StepMarker(props: StepMarkerProps) {
  return (
    <span
      aria-hidden
      className={cx(marker, props.className)}
      data-done={props.done || undefined}
    >
      {props.done ? <Checkmark size={18} /> : props.number}
    </span>
  )
}

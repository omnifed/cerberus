import { css } from '@/styled-system/css'
import { Checkmark } from '@carbon/icons-react'

const tick = css({
  display: 'grid',
  flexShrink: '0',
  h: '1.375rem',
  placeItems: 'center',
  rounded: 'full',
  w: '1.375rem',
  '&[data-state=done]': {
    bgColor: 'success.text.100/20',
    color: 'success.text.100',
  },
  '&[data-state=yours]': {
    border: '2px solid',
    borderColor: 'info.text.100',
  },
})

export function Tick(props: { state?: 'done' | 'yours' }) {
  const state = props.state ?? 'done'
  return (
    <span aria-hidden className={tick} data-state={state}>
      {state === 'done' && <Checkmark size={16} />}
    </span>
  )
}

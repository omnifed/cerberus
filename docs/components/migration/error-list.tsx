import { css } from '@/styled-system/css'
import type { PropsWithChildren } from 'react'
import { Inline } from './inline'

const list = css({
  borderColor: 'page.border.initial',
  borderTopStyle: 'solid',
  borderTopWidth: '1px',
  mb: 'lg',
})

const fix = css({
  borderBottomStyle: 'solid',
  borderBottomWidth: '1px',
  borderColor: 'page.border.initial',
  py: '0.875rem',
  '& > dt': {
    color: 'page.text.initial',
    fontSize: '0.9375rem',
    fontWeight: '600',
    overflowWrap: 'anywhere',
    pb: 'xs',
    '& code': { color: 'page.text.initial' },
  },
  '& > dd code': { bgColor: 'transparent', fontSize: '0.92em', p: '0' },
  '& > dd > p': { fontSize: 'sm', lineHeight: '1.55', pb: '0' },
})

export function ErrorList(props: PropsWithChildren) {
  return <dl className={list}>{props.children}</dl>
}

export function ErrorFix(props: PropsWithChildren<{ title: string }>) {
  return (
    <div className={fix}>
      <dt>
        <Inline>{props.title}</Inline>
      </dt>
      <dd>{props.children}</dd>
    </div>
  )
}

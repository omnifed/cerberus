'use client'

import { Tag, type TagProps } from '@cerberus-design/react'

type Status = 'page' | 'danger'

export function StatusTag(props: { status: Status; onRemove: () => void }) {
  return (
    <Tag palette={props.status} onClick={props.onRemove}>
      {props.status}
    </Tag>
  )
}

export function Badge(props: TagProps) {
  return (
    <Tag gradient="charon-light" {...props}>
      New
    </Tag>
  )
}

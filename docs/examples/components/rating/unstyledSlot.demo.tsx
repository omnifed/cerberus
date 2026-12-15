'use client'

import { Rating } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Rating defaultValue={3} label="Rate this course">
      <Rating.Label textStyle="label-sm" textTransform="uppercase" unstyled />
      <Rating.Item
        color="page.border.initial"
        cursor="pointer"
        transform="skewX(-10deg)"
        transitionDuration="fast"
        transitionProperty="color, scale"
        _highlighted={{ color: 'danger.text.initial', scale: '1.2' }}
        unstyled
      />
    </Rating>
  )
}

'use client'

import { Star, StarFilled } from '@carbon/icons-react'
import { Toggle } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <Toggle.Root
      alignItems="center"
      bgColor="page.surface.200"
      color="page.text.initial"
      cursor="pointer"
      display="inline-flex"
      gap="sm"
      paddingBlock="sm"
      paddingInline="md"
      rounded="sm"
      textStyle="label-md"
      textTransform="uppercase"
      transform="skewX(-10deg)"
      _pressed={{
        bgColor: 'danger.bg.initial',
        color: 'danger.text.inverse',
      }}
    >
      <Toggle.Indicator fallback={<Star />}>
        <StarFilled />
      </Toggle.Indicator>
      Favorite
    </Toggle.Root>
  )
}

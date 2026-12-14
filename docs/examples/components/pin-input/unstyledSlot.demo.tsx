'use client'

import { PinInput } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <PinInput count={4}>
      <PinInput.Input
        bgColor="page.surface.200"
        borderBottom="2px solid"
        borderColor="action.border.initial"
        color="page.text.initial"
        h="12"
        textAlign="center"
        textStyle="heading-sm"
        w="10"
        _focus={{ borderColor: 'danger.border.initial', outline: 'none' }}
        unstyled
      />
    </PinInput>
  )
}

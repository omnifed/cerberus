'use client'

import { Switch } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Switch.Root>
      <Switch.Control
        alignItems="center"
        bgColor="page.surface.200"
        display="inline-flex"
        h="6"
        padding="1"
        rounded="sm"
        transform="skewX(-10deg)"
        w="12"
        _checked={{ bgColor: 'danger.bg.initial' }}
        unstyled
      >
        <Switch.Thumb
          bgColor="page.surface.initial"
          h="4"
          rounded="xs"
          w="4"
          _checked={{ marginInlineStart: 'auto' }}
          unstyled
        />
      </Switch.Control>
      <Switch.Label textTransform="uppercase">
        Receive in app notifications
      </Switch.Label>
      <Switch.HiddenInput />
    </Switch.Root>
  )
}

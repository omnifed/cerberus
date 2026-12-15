'use client'

import { Button, Popover } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Popover trigger={<Button>Trigger</Button>} size="lg">
      <Popover.Content
        bgColor="page.surface.200"
        borderInlineStart="4px solid"
        borderColor="danger.border.initial"
        boxShadow="lg"
        css={{ '--popover-padding': '{spacing.lg}' }}
        maxW="xs"
        transform="skewX(-10deg)"
        zIndex="popover"
        unstyled
      >
        <Popover.Header>
          <Popover.Title color="danger.text.initial" textTransform="uppercase">
            Cerberus Forever
          </Popover.Title>
        </Popover.Header>
        <Popover.Body>
          <Popover.Description>
            The content is unstyled, so it sets the padding variable that the
            header and body read.
          </Popover.Description>
        </Popover.Body>
      </Popover.Content>
    </Popover>
  )
}

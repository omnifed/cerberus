'use client'

import { Stack } from '@/styled-system/jsx'
import { Button, Dialog } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button>open dialog</Button>
      </Dialog.Trigger>

      <Dialog
        bgColor="page.surface.200"
        borderInlineStart="4px solid"
        borderColor="danger.border.initial"
        boxShadow="lg"
        maxW="sm"
        p="lg"
        unstyled
      >
        <Stack gap="md">
          <Dialog.Title
            color="danger.text.initial"
            textStyle="heading-sm"
            textTransform="uppercase"
            unstyled
          >
            Cerberus Forever
          </Dialog.Title>
          <Dialog.Description>
            The content and title are unstyled; the backdrop, positioner and
            description keep their recipe styles.
          </Dialog.Description>
          <Dialog.CloseTrigger asChild>
            <Button>Close</Button>
          </Dialog.CloseTrigger>
        </Stack>
      </Dialog>
    </Dialog.Root>
  )
}

'use client'

import { Stack } from '@/styled-system/jsx'
import { Button, Dialog } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <Dialog.Root size="sm">
      <Dialog.Trigger asChild>
        <Button>open custom dialog</Button>
      </Dialog.Trigger>

      <Dialog
        bgColor="page.surface.200"
        borderInlineStart="4px solid"
        borderColor="danger.border.initial"
        rounded="none"
        transform="skewX(-4deg)"
        _open={{ animationStyle: 'scale-fade-in' }}
      >
        <Dialog.Backdrop backdropFilter="blur(8px)" />
        <Dialog.CloseIconTrigger />

        <Stack gap="md" w="full">
          <Dialog.Title color="danger.text.initial" textTransform="uppercase">
            Cerberus Forever
          </Dialog.Title>
          <Dialog.Description>
            President&apos;s are temporary, but Cerberus is forever.
          </Dialog.Description>
          <Dialog.CloseTrigger asChild>
            <Button palette="danger" shape="squared">
              Close
            </Button>
          </Dialog.CloseTrigger>
        </Stack>
      </Dialog>
    </Dialog.Root>
  )
}

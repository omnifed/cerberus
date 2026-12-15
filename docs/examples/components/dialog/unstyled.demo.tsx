'use client'

import { Button, Dialog } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Dialog.Root unstyled>
      <Dialog.Trigger asChild>
        <Button>open unstyled dialog</Button>
      </Dialog.Trigger>

      <Dialog>
        <Dialog.Positioner unstyled={false} />
        <Dialog.Title>Dialog Title</Dialog.Title>
        <Dialog.Description>
          The dialog has no recipe styles: no backdrop, background, padding or
          animation.
        </Dialog.Description>
        <Dialog.CloseTrigger asChild>
          <Button>Close</Button>
        </Dialog.CloseTrigger>
      </Dialog>
    </Dialog.Root>
  )
}

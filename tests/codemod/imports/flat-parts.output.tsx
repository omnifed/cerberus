'use client'

import { Button } from '@cerberus-design/react'
// Dialog parts
import { Dialog } from '@cerberus-design/react'

export function ConfirmDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button>Open</Button>
      </Dialog.Trigger>
      <Dialog size="sm">
        <Dialog.CloseIconTrigger />
        <Dialog.Title>Delete file?</Dialog.Title>
        <Dialog.Description>This can't be undone.</Dialog.Description>
      </Dialog>
    </Dialog.Root>
  )
}

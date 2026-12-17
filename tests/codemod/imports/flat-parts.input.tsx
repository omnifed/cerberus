'use client'

import { Button } from '@cerberus-design/react'
// Dialog parts
import {
  Dialog,
  DialogCloseIconTrigger,
  DialogDescription,
  DialogHeading,
  DialogProvider,
  DialogTrigger,
} from '@cerberus-design/react'

export function ConfirmDialog() {
  return (
    <DialogProvider>
      <DialogTrigger asChild>
        <Button>Open</Button>
      </DialogTrigger>
      <Dialog size="sm">
        <DialogCloseIconTrigger />
        <DialogHeading>Delete file?</DialogHeading>
        <DialogDescription>This can't be undone.</DialogDescription>
      </Dialog>
    </DialogProvider>
  )
}

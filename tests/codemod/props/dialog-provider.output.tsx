import { Dialog, DialogTrigger } from '@cerberus-design/react'

export const Confirm = () => (
  <Dialog.Root size="sm">
    <DialogTrigger>Open</DialogTrigger>
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

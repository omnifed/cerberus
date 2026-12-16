import { Dialog, DialogTrigger } from '@cerberus-design/react'

export const Confirm = () => (
  <Dialog.Root>
    <DialogTrigger>Open</DialogTrigger>
    <Dialog size="sm">Body</Dialog>
  </Dialog.Root>
)

import { Dialog, DialogProvider, DialogTrigger } from '@cerberus-design/react'

export const Confirm = () => (
  <DialogProvider>
    <DialogTrigger>Open</DialogTrigger>
    <Dialog size="sm">Body</Dialog>
  </DialogProvider>
)

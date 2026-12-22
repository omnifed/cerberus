'use client'

import { Button, DialogProvider, DialogTrigger } from '@cerberus-design/react'
import { ConfirmDialog } from './confirm-dialog'

export function ConfirmPage() {
  return (
    <DialogProvider>
      <DialogTrigger asChild>
        <Button>Delete</Button>
      </DialogTrigger>
      <ConfirmDialog title="Delete this file?" />
    </DialogProvider>
  )
}

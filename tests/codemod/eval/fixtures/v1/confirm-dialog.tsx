'use client'

import { Dialog, DialogHeading } from '@cerberus-design/react'

/** Rendered inside a DialogProvider that its caller owns. */
export function ConfirmDialog(props: { title: string }) {
  return (
    <Dialog size="sm">
      <DialogHeading>{props.title}</DialogHeading>
    </Dialog>
  )
}

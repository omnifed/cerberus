'use client'

import { DatePicker, Dialog, Textarea, Tooltip } from '@cerberus-design/react'

export function Example(props: { open: boolean }) {
  return (
    <Dialog.Root open={props.open}>
      <Dialog>
        <Tooltip content="Download">
          <button type="button">Download</button>
        </Tooltip>
        <Textarea maxLength={100} />
        <Textarea resize="none" />
        <DatePicker.Content />
      </Dialog>
    </Dialog.Root>
  )
}

// Kept: a recipe size, and lazyMount (Ark's prop)
export const kept = (
  <Dialog.Root lazyMount size="sm">
    <Dialog>Text</Dialog>
  </Dialog.Root>
)

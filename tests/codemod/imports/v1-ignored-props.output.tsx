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

// Kept: lazyMount (Ark's prop). Dropped: a recipe size too, which v1 ignored
// on the provider as it did any other value
export const kept = (
  <Dialog.Root lazyMount>
    <Dialog>Text</Dialog>
  </Dialog.Root>
)

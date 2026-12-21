'use client'

import {
  DatePickerParts,
  Dialog,
  DialogProvider,
  Textarea,
  Tooltip,
} from '@cerberus-design/react'
import { datePicker } from 'styled-system/recipes'

export function Example(props: { open: boolean }) {
  return (
    <DialogProvider lazyLoad unMountOnExit open={props.open} size="30%">
      <Dialog>
        <Tooltip content="Download" asChild placement="bottom">
          <button type="button">Download</button>
        </Tooltip>
        <Textarea resize={false} maxLength={100} />
        <Textarea resize="none" />
        <DatePickerParts.Content className={datePicker()} />
      </Dialog>
    </DialogProvider>
  )
}

// Kept: lazyMount (Ark's prop). Dropped: a recipe size too, which v1 ignored
// on the provider as it did any other value
export const kept = (
  <DialogProvider lazyMount size="sm">
    <Dialog>Text</Dialog>
  </DialogProvider>
)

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

// Kept: a recipe size, and lazyMount (Ark's prop)
export const kept = (
  <DialogProvider lazyMount size="sm">
    <Dialog>Text</Dialog>
  </DialogProvider>
)

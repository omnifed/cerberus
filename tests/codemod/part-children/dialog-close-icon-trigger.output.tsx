// v1 DialogCloseIconTrigger always rendered its own close icon and ignored
// its children, so v2/imports drops them. An icon only those children used
// loses its import.
import React from 'react'
import { Close } from '@carbon/icons-react'
import { Dialog, Show } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

export const Dropped = ({ label }: { label: string }) => (
  <>
    <Dialog.CloseIconTrigger />
    <C.Dialog.CloseIconTrigger className="close" aria-label={label} />
    <Dialog.CloseIconTrigger />
    <Dialog.CloseIconTrigger />
  </>
)

// Kept: Show is still used here
export const StillUsed = () => <Show when>ok</Show>

// A spread can pass children, which v2 would show once these are gone
export const Spread = (props: object) => (
  // TODO(cerberus-v2): v1 DialogCloseIconTrigger always showed the close icon and ignored its children. v2 Dialog.CloseIconTrigger shows children instead of the icon, and the spread here can pass some: remove these children, and pass none in the spread, to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-close-icon-trigger-children]
  <Dialog.CloseIconTrigger {...props}>
    <Close />
  </Dialog.CloseIconTrigger>
)

// Near misses: no children, or only a comment
export const NearMiss = (props: object) => (
  <>
    <Dialog.CloseIconTrigger {...props} />
    <Dialog.CloseIconTrigger>{/* the v1 icon */}</Dialog.CloseIconTrigger>
  </>
)

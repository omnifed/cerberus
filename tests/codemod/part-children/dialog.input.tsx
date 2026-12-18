import {
  Dialog,
  DialogBackdrop,
  DialogHeading,
  DialogParts,
  DialogPositioner as Positioner,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered a second positioner inside the content; v2 drops its children
export const Nested = () => (
  <Dialog>
    <Positioner>
      <DialogHeading>Title</DialogHeading>
    </Positioner>
  </Dialog>
)

// Self-closing, in a fragment, next to content, with a spread on the dialog
export const Backdrop = (props: object) => (
  <Dialog {...props}>
    <>
      <DialogBackdrop className="dim" />
    </>
    <p>Body</p>
  </Dialog>
)

// A namespace import, and a `*Parts` member behind a condition
export const Namespaced = ({ open }: { open: boolean }) => (
  <C.Dialog>{open && <DialogParts.Positioner />}</C.Dialog>
)

// Mixed flat and namespace use, in an array
export const Mixed = () => (
  <Dialog>{[<C.DialogBackdrop key="backdrop" />]}</Dialog>
)

// Near misses: a part nested deeper, other parts, and parts outside a Dialog
export const NearMiss = () => (
  <>
    <Dialog>
      <div>
        <Positioner />
      </div>
      <DialogHeading>Title</DialogHeading>
    </Dialog>
    <Positioner>
      <DialogBackdrop />
    </Positioner>
  </>
)

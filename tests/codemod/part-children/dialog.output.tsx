import { Dialog } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered a second positioner inside the content; v2 drops its children
export const Nested = () => (
  // TODO(cerberus-v2): v1 Dialog rendered a direct DialogBackdrop or DialogPositioner child inside its content, next to its own. v2 Dialog reads it as props for its own backdrop or positioner, and drops a positioner's children. Move the children into Dialog and keep the part, self-closing, only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-part-child]
  <Dialog>
    <Dialog.Positioner>
      <Dialog.Title>Title</Dialog.Title>
    </Dialog.Positioner>
  </Dialog>
)

// Self-closing, in a fragment, next to content, with a spread on the dialog
export const Backdrop = (props: object) => (
  // TODO(cerberus-v2): v1 Dialog rendered a direct DialogBackdrop or DialogPositioner child inside its content, next to its own. v2 Dialog reads it as props for its own backdrop or positioner, and drops a positioner's children. Move the children into Dialog and keep the part, self-closing, only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-part-child]
  <Dialog {...props}>
    <>
      <Dialog.Backdrop className="dim" />
    </>
    <p>Body</p>
  </Dialog>
)

// A namespace import, and a `*Parts` member behind a condition
export const Namespaced = ({ open }: { open: boolean }) => (
  // TODO(cerberus-v2): v1 Dialog rendered a direct DialogBackdrop or DialogPositioner child inside its content, next to its own. v2 Dialog reads it as props for its own backdrop or positioner, and drops a positioner's children. Move the children into Dialog and keep the part, self-closing, only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-part-child]
  <C.Dialog>{open && <Dialog.Positioner />}</C.Dialog>
)

// Mixed flat and namespace use, in an array
export const Mixed = () => (
  // TODO(cerberus-v2): v1 Dialog rendered a direct DialogBackdrop or DialogPositioner child inside its content, next to its own. v2 Dialog reads it as props for its own backdrop or positioner, and drops a positioner's children. Move the children into Dialog and keep the part, self-closing, only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-part-child]
  <Dialog>{[<C.Dialog.Backdrop key="backdrop" />]}</Dialog>
)

// Near misses: a part nested deeper, other parts, and parts outside a Dialog
export const NearMiss = () => (
  <>
    <Dialog>
      <div>
        <Dialog.Positioner />
      </div>
      <Dialog.Title>Title</Dialog.Title>
    </Dialog>
    <Dialog.Positioner>
      <Dialog.Backdrop />
    </Dialog.Positioner>
  </>
)

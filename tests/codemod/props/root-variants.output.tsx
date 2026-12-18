import { Collapsible, Dialog, type DialogProps } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// size moves to the enclosing root, also through a spread and a namespace
export const Basic = () => (
  <Dialog.Root size="sm">
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

export const Spread = (props: DialogProps) => (
  <Dialog.Root {...props} size={props.size}>
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

export const Namespaced = () => (
  <C.Dialog.Root size="lg">
    <C.Dialog>Body</C.Dialog>
  </C.Dialog.Root>
)

// Nested dialogs: each size goes to its own root
export const Nested = () => (
  <Dialog.Root size="lg">
    <Dialog>
      <Dialog.Root size="sm">
        <Dialog>Inner</Dialog>
      </Dialog.Root>
    </Dialog>
  </Dialog.Root>
)

// No root here, or a root that already sets it: flagged
// TODO(cerberus-v2): size moved from <Dialog> to <Dialog.Root> in v2: move it to the Dialog.Root around this Dialog. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [variant-root-missing]
export const NoRoot = () => <Dialog size="md">Body</Dialog>

export const Both = () => (
  <Dialog.Root size="sm">
    {/* TODO(cerberus-v2): size moved from <Dialog> to <Dialog.Root> in v2, and the Dialog.Root already sets it: keep one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [variant-root-conflict] */}
    <Dialog size="lg">Body</Dialog>
  </Dialog.Root>
)

export const Fade = () => (
  <Collapsible.Root effect="none">
    <Collapsible.Trigger>Toggle</Collapsible.Trigger>
    <Collapsible.Content>Content</Collapsible.Content>
  </Collapsible.Root>
)

export const Plain = () => (
  <Collapsible.Root>
    <Collapsible.Content>Content</Collapsible.Content>
  </Collapsible.Root>
)

// A RootProvider takes the variants too
export const Provider = ({ dialog }: { dialog: any }) => (
  <Dialog.RootProvider value={dialog} size="auto">
    <Dialog>Body</Dialog>
  </Dialog.RootProvider>
)

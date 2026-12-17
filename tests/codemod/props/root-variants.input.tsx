import {
  Collapsible,
  Dialog,
  DialogProvider,
  type DialogProps,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// size moves to the enclosing root, also through a spread and a namespace
export const Basic = () => (
  <DialogProvider>
    <Dialog size="sm">Body</Dialog>
  </DialogProvider>
)

export const Spread = (props: DialogProps) => (
  <Dialog.Root {...props}>
    <Dialog size={props.size}>Body</Dialog>
  </Dialog.Root>
)

export const Namespaced = () => (
  <C.Dialog.Root>
    <C.Dialog size="lg">Body</C.Dialog>
  </C.Dialog.Root>
)

// Nested dialogs: each size goes to its own root
export const Nested = () => (
  <Dialog.Root>
    <Dialog size="lg">
      <Dialog.Root>
        <Dialog size="sm">Inner</Dialog>
      </Dialog.Root>
    </Dialog>
  </Dialog.Root>
)

// No root here, or a root that already sets it: flagged
export const NoRoot = () => <Dialog size="md">Body</Dialog>

export const Both = () => (
  <Dialog.Root size="sm">
    <Dialog size="lg">Body</Dialog>
  </Dialog.Root>
)

export const Fade = () => (
  <Collapsible.Root>
    <Collapsible.Trigger>Toggle</Collapsible.Trigger>
    <Collapsible.Content effect="none">Content</Collapsible.Content>
  </Collapsible.Root>
)

export const Plain = () => (
  <Collapsible.Root>
    <Collapsible.Content>Content</Collapsible.Content>
  </Collapsible.Root>
)

// A RootProvider takes the variants too
export const Provider = ({ dialog }: { dialog: any }) => (
  <Dialog.RootProvider value={dialog}>
    <Dialog size="auto">Body</Dialog>
  </Dialog.RootProvider>
)

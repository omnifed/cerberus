import { Dialog } from '@cerberus-design/react'

// v1 `DialogRoot` (and `DialogProvider`, `DialogParts.Root`) was
// `withNoRecipe(Dialog.Root)`: Ark's root renders no element and no recipe
// ran, so a `size` there did nothing (`v1.9.0:dialog/primitives.tsx`). Only
// the content's `size` styled the dialog, `md` by default. v2 `Dialog.Root`
// styles the content with its `size`.

// v1 rendered md: the provider's size is dropped
export const ProviderOnly = () => (
  <Dialog.Root>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

// v1 rendered lg, the content's: it moves to the root, with no flag
export const ProviderAndContent = () => (
  <Dialog.Root size="lg">
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

// v1 rendered lg: unchanged from before, the content's size moves up
export const ContentOnly = () => (
  <Dialog.Root size="lg">
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

// v1 rendered lg: a string in braces moves to the root written plainly,
// `size="lg"`
export const Braced = () => (
  <Dialog.Root size="lg">
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

// v1 rendered md whatever the expression was: dropped
export const Dynamic = ({ compact }: { compact: boolean }) => (
  <Dialog.Root>
    <Dialog>Body</Dialog>
  </Dialog.Root>
)

// v1 rendered the content's xs: the provider's size goes, before or after
// a spread (v1 ignored a size from the spread too), and the content's
// moves to the end, so it wins over the spread
export const Spread = (props: { open: boolean }) => (
  <>
    <Dialog.Root {...props} size="xs">
      <Dialog>Body</Dialog>
    </Dialog.Root>
    <Dialog.Root {...props}>
      <Dialog>Body</Dialog>
    </Dialog.Root>
  </>
)

// v1 rendered lg, then full: the other spellings of the root, and the
// primitive content (`withSlotRecipe(Dialog.Content, 'content')`), whose
// size in v2 would be Panda's width and height
export const Spellings = () => (
  <>
    <Dialog.Root size="lg">
      <Dialog.Content>Body</Dialog.Content>
    </Dialog.Root>
    <Dialog.Root size="full">
      <Dialog.Content>Body</Dialog.Content>
    </Dialog.Root>
  </>
)

// v1 rendered auto: a lone primitive content's size has no root here to move
// to, so it's flagged
export const ContentElsewhere = () => (
  // TODO(cerberus-v2): size moved from <Dialog.Content> to <Dialog.Root> in v2: move it to the Dialog.Root around this Dialog.Content. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [variant-root-missing]
  <Dialog.Content size="auto">Body</Dialog.Content>
)

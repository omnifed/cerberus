import {
  Dialog,
  DialogContent,
  DialogParts,
  DialogProvider,
  DialogRoot,
  DialogTrigger,
} from '@cerberus-design/react'

// v1 `DialogRoot` (and `DialogProvider`, `DialogParts.Root`) was
// `withNoRecipe(Dialog.Root)`: Ark's root renders no element and no recipe
// ran, so a `size` there did nothing (`v1.9.0:dialog/primitives.tsx`). Only
// the content's `size` styled the dialog, `md` by default. v2 `Dialog.Root`
// styles the content with its `size`.

// v1 rendered md: the provider's size is dropped
export const ProviderOnly = () => (
  <DialogProvider size="sm">
    <DialogTrigger>Open</DialogTrigger>
    <Dialog>Body</Dialog>
  </DialogProvider>
)

// v1 rendered lg, the content's: it moves to the root, with no flag
export const ProviderAndContent = () => (
  <DialogProvider size="sm">
    <Dialog size="lg">Body</Dialog>
  </DialogProvider>
)

// v1 rendered lg: unchanged from before, the content's size moves up
export const ContentOnly = () => (
  <DialogProvider>
    <Dialog size="lg">Body</Dialog>
  </DialogProvider>
)

// v1 rendered lg: a string in braces moves to the root written plainly,
// `size="lg"`
export const Braced = () => (
  <DialogProvider>
    <Dialog size={`lg`}>Body</Dialog>
  </DialogProvider>
)

// v1 rendered md whatever the expression was: dropped
export const Dynamic = ({ compact }: { compact: boolean }) => (
  <DialogProvider size={compact ? 'sm' : 'lg'}>
    <Dialog>Body</Dialog>
  </DialogProvider>
)

// v1 rendered the content's xs: the provider's size goes, before or after
// a spread (v1 ignored a size from the spread too), and the content's
// moves to the end, so it wins over the spread
export const Spread = (props: { open: boolean }) => (
  <>
    <DialogProvider {...props} size="sm">
      <Dialog size="xs">Body</Dialog>
    </DialogProvider>
    <DialogProvider size="sm" {...props}>
      <Dialog>Body</Dialog>
    </DialogProvider>
  </>
)

// v1 rendered lg, then full: the other spellings of the root, and the
// primitive content (`withSlotRecipe(Dialog.Content, 'content')`), whose
// size in v2 would be Panda's width and height
export const Spellings = () => (
  <>
    <DialogRoot size="sm">
      <DialogContent size="lg">Body</DialogContent>
    </DialogRoot>
    <DialogParts.Root size="auto">
      <DialogParts.Content size="full">Body</DialogParts.Content>
    </DialogParts.Root>
  </>
)

// v1 rendered auto: a lone primitive content's size has no root here to move
// to, so it's flagged
export const ContentElsewhere = () => (
  <DialogContent size="auto">Body</DialogContent>
)

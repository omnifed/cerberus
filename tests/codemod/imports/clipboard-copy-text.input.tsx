import { Clipboard, ClipboardInput } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 always showed "Copy" and ignored these children
export const Custom = () => (
  <Clipboard.Root value="text">
    <ClipboardInput />
    <Clipboard.CopyText>Copy link</Clipboard.CopyText>
    <C.Clipboard.CopyText copied="Done">
      <span>Copy</span>
    </C.Clipboard.CopyText>
  </Clipboard.Root>
)

// Near misses: no children, and a value use
export const NearMiss = () => (
  <>
    <Clipboard.CopyText color="currentColor" />
    <Clipboard.CopyText>
      {/* the default text */}
    </Clipboard.CopyText>
  </>
)
export const map = { copy: Clipboard.CopyText }

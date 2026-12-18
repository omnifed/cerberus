import { Clipboard } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 always showed "Copy" and ignored these children
export const Custom = () => (
  <Clipboard.Root value="text">
    <Clipboard.Input />
    {/* TODO(cerberus-v2): v1 Clipboard.CopyText always showed "Copy" and ignored these children. v2 Clipboard.CopyText shows them instead: remove them to keep "Copy". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#clipboard [clipboard-copy-text-children] */}
    <Clipboard.CopyText>Copy link</Clipboard.CopyText>
    {/* TODO(cerberus-v2): v1 Clipboard.CopyText always showed "Copy" and ignored these children. v2 Clipboard.CopyText shows them instead: remove them to keep "Copy". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#clipboard [clipboard-copy-text-children] */}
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

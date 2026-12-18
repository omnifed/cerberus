import { Clipboard } from '@cerberus-design/react'

// No evidence of v1 or v2 code: the children are flagged either way, and
// a use without them is the same in both
export const Custom = () => (
  <Clipboard.Root value="text">
    {/* TODO(cerberus-v2): v1 Clipboard.CopyText always showed "Copy" and ignored these children. v2 Clipboard.CopyText shows them instead: remove them to keep "Copy". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#clipboard [clipboard-copy-text-children] */}
    <Clipboard.CopyText>Copy link</Clipboard.CopyText>
    <Clipboard.CopyText />
  </Clipboard.Root>
)

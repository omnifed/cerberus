import { Clipboard } from '@cerberus-design/react'

// No evidence of v1 or v2 code: the children are flagged either way, and
// a use without them is the same in both
export const Custom = () => (
  <Clipboard.Root value="text">
    <Clipboard.CopyText>Copy link</Clipboard.CopyText>
    <Clipboard.CopyText />
  </Clipboard.Root>
)

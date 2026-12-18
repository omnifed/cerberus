import { Clipboard } from '@cerberus-design/react'
import { Copy } from './icons'

// v1 Clipboard.Trigger had the "Copy" tooltip and Clipboard.Indicator the
// icons: v2 TriggerWithTooltip and CopyIndicator
export const Copier = () => (
  <Clipboard.Root value="text">
    <Clipboard.TriggerWithTooltip aria-label="Copy">
      <Clipboard.CopyIndicator />
    </Clipboard.TriggerWithTooltip>
    {/* TODO(cerberus-v2): v1 Clipboard.Indicator always showed its copy icon and ignored these children. Clipboard.CopyIndicator shows them instead of the icon: remove them to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#clipboard [clipboard-indicator-children] */}
    <Clipboard.Indicator> </Clipboard.Indicator>
  </Clipboard.Root>
)

// v1 ignored these children and kept its icon: flagged
export const CustomIcon = () => (
  // TODO(cerberus-v2): v1 Clipboard.Indicator always showed its copy icon and ignored these children. Clipboard.CopyIndicator shows them instead of the icon: remove them to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#clipboard [clipboard-indicator-children]
  <Clipboard.Indicator>
    <Copy />
  </Clipboard.Indicator>
)

// Flat ClipboardTrigger and ClipboardIndicator were the raw parts in v1 too
export const Raw = () => (
  <Clipboard.Trigger>
    <Clipboard.Indicator copied="Copied">Copy</Clipboard.Indicator>
  </Clipboard.Trigger>
)

export const map = { trigger: Clipboard.TriggerWithTooltip }

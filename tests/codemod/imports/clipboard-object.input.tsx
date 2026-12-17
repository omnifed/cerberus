import {
  Clipboard,
  ClipboardIndicator,
  ClipboardTrigger,
} from '@cerberus-design/react'
import { Copy } from './icons'

// v1 Clipboard.Trigger had the "Copy" tooltip and Clipboard.Indicator the
// icons: v2 TriggerWithTooltip and CopyIndicator
export const Copier = () => (
  <Clipboard.Root value="text">
    <Clipboard.Trigger aria-label="Copy">
      <Clipboard.Indicator />
    </Clipboard.Trigger>
    <Clipboard.Indicator> </Clipboard.Indicator>
  </Clipboard.Root>
)

// v1 ignored these children and kept its icon: flagged
export const CustomIcon = () => (
  <Clipboard.Indicator>
    <Copy />
  </Clipboard.Indicator>
)

// Flat ClipboardTrigger and ClipboardIndicator were the raw parts in v1 too
export const Raw = () => (
  <ClipboardTrigger>
    <ClipboardIndicator copied="Copied">Copy</ClipboardIndicator>
  </ClipboardTrigger>
)

export const map = { trigger: Clipboard.Trigger }

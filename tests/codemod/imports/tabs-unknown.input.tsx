import { Tabs } from '@cerberus-design/react'
import type { ReactNode } from 'react'

// Only members v1 and v2 share, and no Cerberus version: flagged
export const List = ({ children }: { children: ReactNode }) => (
  <Tabs.List>{children}</Tabs.List>
)

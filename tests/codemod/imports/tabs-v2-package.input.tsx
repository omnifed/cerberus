import { Tabs } from '@cerberus-design/react'
import type { ReactNode } from 'react'

// Only members v1 and v2 share, and package.json asks for Cerberus 2
export const List = ({ children }: { children: ReactNode }) => (
  <Tabs.List>{children}</Tabs.List>
)

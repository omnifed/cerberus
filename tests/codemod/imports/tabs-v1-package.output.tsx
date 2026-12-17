import { Tabs } from '@cerberus-design/react'
import type { ReactNode } from 'react'

// Only members v1 and v2 share, but package.json asks for Cerberus 1
export const List = ({ children }: { children: ReactNode }) => (
  <Tabs.ListGroup>{children}</Tabs.ListGroup>
)

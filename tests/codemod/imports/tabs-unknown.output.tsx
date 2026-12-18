import { Tabs } from '@cerberus-design/react'
import type { ReactNode } from 'react'

// Only members v1 and v2 share, and no Cerberus version: flagged
export const List = ({ children }: { children: ReactNode }) => (
  // TODO(cerberus-v2): v1 Tabs.List is Tabs.ListGroup in v2, where Tabs.List is another component. Nothing in this file or package.json says whether it's v1 code: if it is, use Tabs.ListGroup. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tabs [v1-object-unknown]
  <Tabs.List>{children}</Tabs.List>
)

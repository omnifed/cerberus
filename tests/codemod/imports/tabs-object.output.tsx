import type { ComponentProps } from 'react'
import { Tabs } from '@cerberus-design/react'

// v1 Tabs.List rendered the active indicator: v2 Tabs.ListGroup. Tabs.Tab
// shows this is v1 code.
export const ObjectTabs = () => (
  <Tabs.Root defaultValue="a">
    <Tabs.ListGroup aria-label="Sections">
      <Tabs.Tab value="a">A</Tabs.Tab>
    </Tabs.ListGroup>
    <Tabs.Panel value="a">A</Tabs.Panel>
  </Tabs.Root>
)

// Flat TabsList and TabsParts.List were the bare list in v1 too
export const FlatTabs = () => (
  <Tabs.Root defaultValue="a">
    <Tabs.List>
      <Tabs.Trigger value="a">A</Tabs.Trigger>
    </Tabs.List>
    <Tabs.List />
  </Tabs.Root>
)

// v1 drew this indicator and its own: v2 ListGroup patches its own with it
export const TwoIndicators = () => (
  // TODO(cerberus-v2): v1 Tabs.List rendered this indicator and its own after it. Tabs.ListGroup reads a direct Tabs.Indicator child as props for its own indicator: keep one, or use Tabs.List with this indicator alone. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tabs [tabs-list-indicator]
  <Tabs.List>
    <>
      <Tabs.Indicator />
    </>
  </Tabs.List>
)

export const SelfClosing = () => <Tabs.ListGroup />
export const parts = { list: Tabs.ListGroup }
export type ListProps = ComponentProps<typeof Tabs.ListGroup>

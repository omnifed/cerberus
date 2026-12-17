import type { ComponentProps } from 'react'
import { Tabs, TabsList, TabsParts } from '@cerberus-design/react'

// v1 Tabs.List rendered the active indicator: v2 Tabs.ListGroup. Tabs.Tab
// shows this is v1 code.
export const ObjectTabs = () => (
  <Tabs.Root defaultValue="a">
    <Tabs.List aria-label="Sections">
      <Tabs.Tab value="a">A</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="a">A</Tabs.Panel>
  </Tabs.Root>
)

// Flat TabsList and TabsParts.List were the bare list in v1 too
export const FlatTabs = () => (
  <TabsParts.Root defaultValue="a">
    <TabsList>
      <TabsParts.Trigger value="a">A</TabsParts.Trigger>
    </TabsList>
    <TabsParts.List />
  </TabsParts.Root>
)

// v1 drew this indicator and its own: v2 ListGroup patches its own with it
export const TwoIndicators = () => (
  <Tabs.List>
    <>
      <TabsParts.Indicator />
    </>
  </Tabs.List>
)

export const SelfClosing = () => <Tabs.List />
export const parts = { list: Tabs.List }
export type ListProps = ComponentProps<typeof Tabs.List>

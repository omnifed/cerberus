import { Tabs } from '@cerberus-design/react'

// Already v2: Tabs.Trigger is a v2 member, so Tabs.List is the bare list
export const V2Tabs = () => (
  <Tabs.Root defaultValue="a">
    <Tabs.List>
      <Tabs.Trigger value="a">A</Tabs.Trigger>
      <Tabs.Indicator />
    </Tabs.List>
  </Tabs.Root>
)

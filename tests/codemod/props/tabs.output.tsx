import { Tabs } from '@cerberus-design/react'

export const Settings = () => (
  <Tabs.Root defaultValue="a">
    <Tabs.List>
      <Tabs.Trigger value="a">A</Tabs.Trigger>
      <Tabs.Trigger value="b">B</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="a">A</Tabs.Content>
    <Tabs.Content value="b">B</Tabs.Content>
  </Tabs.Root>
)

export const Trigger = Tabs.Trigger

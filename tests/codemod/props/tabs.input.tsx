import { Tabs } from '@cerberus-design/react'

export const Settings = () => (
  <Tabs.Root defaultValue="a">
    <Tabs.List>
      <Tabs.Tab value="a">A</Tabs.Tab>
      <Tabs.Tab value="b">B</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="a">A</Tabs.Panel>
    <Tabs.Panel value="b">B</Tabs.Panel>
  </Tabs.Root>
)

export const Trigger = Tabs.Tab

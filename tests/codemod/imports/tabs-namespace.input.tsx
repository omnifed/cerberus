import * as C from '@cerberus-design/react'

// Through a namespace import: C.Tabs.Tab shows this is v1 code
export const NamespaceTabs = () => (
  <C.Tabs.Root>
    <C.Tabs.List>
      <C.Tabs.Tab value="a">A</C.Tabs.Tab>
    </C.Tabs.List>
    <C.TabsList />
  </C.Tabs.Root>
)

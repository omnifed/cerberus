import * as C from '@cerberus-design/react'

// Through a namespace import: C.Tabs.Tab shows this is v1 code
export const NamespaceTabs = () => (
  <C.Tabs.Root>
    <C.Tabs.ListGroup>
      <C.Tabs.Tab value="a">A</C.Tabs.Tab>
    </C.Tabs.ListGroup>
    <C.Tabs.List />
  </C.Tabs.Root>
)

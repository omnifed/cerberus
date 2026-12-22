'use client'

import { Tabs, Tag } from '@cerberus-design/react'

export function Filters(props: { onClear: () => void }) {
  return (
    <Tabs.Root defaultValue="all">
      <Tabs.List>
        <Tabs.Trigger value="all">All</Tabs.Trigger>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Content value="all">
        <Tag palette="page" onClick={props.onClear}>
          Clear
        </Tag>
      </Tabs.Content>
    </Tabs.Root>
  )
}

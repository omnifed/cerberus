'use client'

import { Button, Menu } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Menu unstyled>
      <Menu.Trigger asChild>
        <Button>Trigger</Button>
      </Menu.Trigger>
      <Menu.ContentGroup>
        <Menu.Item value="item_1">Item 1</Menu.Item>
        <Menu.Item value="item_2">Item 2</Menu.Item>
      </Menu.ContentGroup>
    </Menu>
  )
}

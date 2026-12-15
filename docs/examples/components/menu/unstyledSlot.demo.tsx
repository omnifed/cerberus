'use client'

import { Button, Menu } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Menu>
      <Menu.Trigger asChild>
        <Button>Trigger</Button>
      </Menu.Trigger>
      <Menu.ContentGroup
        bgColor="page.surface.200"
        borderInlineStart="4px solid"
        borderColor="danger.border.initial"
        boxShadow="lg"
        minW="12rem"
        p="xs"
        zIndex="popover"
        unstyled
      >
        <Menu.ItemGroup>
          <Menu.ItemGroupLabel
            color="danger.text.initial"
            px="md"
            py="xs"
            textStyle="heading-2xs"
            textTransform="uppercase"
            unstyled
          >
            Underworld
          </Menu.ItemGroupLabel>
          <Menu.Item value="hades">Hades</Menu.Item>
          <Menu.Item value="persephone">Persephone</Menu.Item>
        </Menu.ItemGroup>
      </Menu.ContentGroup>
    </Menu>
  )
}

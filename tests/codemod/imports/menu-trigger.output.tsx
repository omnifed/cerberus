import type { ComponentProps } from 'react'
import { Button, Menu } from '@cerberus-design/react'

type TriggerProps = ComponentProps<typeof Menu.Trigger>

export function Actions(props: TriggerProps) {
  return (
    <>
      <Menu>
        <Menu.Trigger asChild>
          <Button>Plain</Button>
        </Menu.Trigger>
        <Menu.ContentGroup>
          <Menu.Item value="a">A</Menu.Item>
        </Menu.ContentGroup>
      </Menu>
      <Menu>
        <Menu.Trigger id="with-props" data-test="x" asChild>
          <Button>With props</Button>
        </Menu.Trigger>
      </Menu>
      <Menu>
        <Menu.Trigger {...props} asChild>
          <Button>Spread</Button>
        </Menu.Trigger>
      </Menu>
      <Menu>
        <Menu.Trigger id="ignored" asChild>
          <Button>v1 ignored asChild</Button>
        </Menu.Trigger>
      </Menu>
      <Menu>
        <Menu.Trigger {...props} asChild />
      </Menu>
      <Menu>
        <Menu.Trigger asChild>
          <Button>Aliased</Button>
        </Menu.Trigger>
      </Menu>
    </>
  )
}

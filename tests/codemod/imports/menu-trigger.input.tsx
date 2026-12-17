import type { ComponentProps } from 'react'
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  MenuTrigger as Trigger,
} from '@cerberus-design/react'

type TriggerProps = ComponentProps<typeof MenuTrigger>

export function Actions(props: TriggerProps) {
  return (
    <>
      <Menu>
        <MenuTrigger>
          <Button>Plain</Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value="a">A</MenuItem>
        </MenuContent>
      </Menu>
      <Menu>
        <MenuTrigger id="with-props" data-test="x">
          <Button>With props</Button>
        </MenuTrigger>
      </Menu>
      <Menu>
        <MenuTrigger {...props}>
          <Button>Spread</Button>
        </MenuTrigger>
      </Menu>
      <Menu>
        <MenuTrigger asChild={false} id="ignored">
          <Button>v1 ignored asChild</Button>
        </MenuTrigger>
      </Menu>
      <Menu>
        <MenuTrigger {...props} />
      </Menu>
      <Menu>
        <Trigger>
          <Button>Aliased</Button>
        </Trigger>
      </Menu>
    </>
  )
}

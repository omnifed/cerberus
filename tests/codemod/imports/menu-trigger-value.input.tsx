import { Button, Menu, MenuTrigger } from '@cerberus-design/react'
import { Slot } from './slot'

const parts = {
  trigger: MenuTrigger,
}

export function Actions() {
  return (
    <Menu>
      <Slot as={MenuTrigger}>
        <Button>Open</Button>
      </Slot>
      <MenuTrigger>
        <Button>Open</Button>
      </MenuTrigger>
      <parts.trigger />
    </Menu>
  )
}

export { MenuTrigger }

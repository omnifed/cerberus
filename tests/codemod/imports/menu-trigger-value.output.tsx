import { Button, Menu, MenuTrigger } from '@cerberus-design/react'
import { Slot } from './slot'

const parts = {
  // TODO(cerberus-v2): MenuTrigger was <Menu.Trigger asChild> in v1 and is gone in v2. This use isn't a JSX element, so asChild can't be added: render <Menu.Trigger asChild {...props} /> here instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-trigger-value]
  trigger: MenuTrigger,
}

export function Actions() {
  return (
    <Menu>
      {/* TODO(cerberus-v2): MenuTrigger was <Menu.Trigger asChild> in v1 and is gone in v2. This use isn't a JSX element, so asChild can't be added: render <Menu.Trigger asChild {...props} /> here instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-trigger-value] */}
      <Slot as={MenuTrigger}>
        <Button>Open</Button>
      </Slot>
      <Menu.Trigger asChild>
        <Button>Open</Button>
      </Menu.Trigger>
      <parts.trigger />
    </Menu>
  )
}

// TODO(cerberus-v2): MenuTrigger was <Menu.Trigger asChild> in v1 and is gone in v2. This use isn't a JSX element, so asChild can't be added: render <Menu.Trigger asChild {...props} /> here instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-trigger-value]
export { MenuTrigger }

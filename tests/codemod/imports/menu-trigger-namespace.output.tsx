import * as C from '@cerberus-design/react'

export function Actions() {
  return (
    <C.Menu>
      <C.Menu.Trigger asChild>
        <C.Button>Open</C.Button>
      </C.Menu.Trigger>
      {/* TODO(cerberus-v2): MenuTrigger was <Menu.Trigger asChild> in v1 and is gone in v2. This use isn't a JSX element, so asChild can't be added: render <Menu.Trigger asChild {...props} /> here instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-trigger-value] */}
      <C.Slot as={C.MenuTrigger} />
    </C.Menu>
  )
}

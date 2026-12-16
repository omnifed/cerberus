// TODO(cerberus-v2): MenuTrigger is Menu.Trigger with asChild in v2: write <Menu.Trigger asChild>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu
import { Menu, MenuTrigger } from '@cerberus-design/react'

export function Actions() {
  return (
    <Menu>
      {/* TODO(cerberus-v2): MenuTrigger is Menu.Trigger with asChild in v2: write <Menu.Trigger asChild>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu */}
      <MenuTrigger>Open</MenuTrigger>
    </Menu>
  )
}

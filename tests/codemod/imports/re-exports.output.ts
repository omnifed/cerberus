import { Table, Dialog } from '@cerberus-design/react'
export { Button } from '@cerberus-design/react'
export const Thead = Table.Header
export const Body = Table.Body
export type { DialogTitleProps as DialogHeadingProps, TableHeaderProps as HeadProps } from '@cerberus-design/react'
export const DialogParts = Dialog
export * from '@cerberus-design/react/buttons'
// TODO(cerberus-v2): MenuTrigger was <Menu.Trigger asChild> in v1 and is gone in v2. This use isn't a JSX element, so asChild can't be added: render <Menu.Trigger asChild {...props} /> here instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-trigger-value]
export { MenuTrigger } from '@cerberus-design/react'

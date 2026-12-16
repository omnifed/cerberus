'use client'
import {
  Menu,
  // TODO(cerberus-v2): MenuTrigger is Menu.Trigger with asChild in v2: write <Menu.Trigger asChild>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu
  MenuTrigger,
  Text,
  // TODO(cerberus-v2): useAvatarContext was removed. Use useAvatar() with Avatar.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces
  useAvatarContext,
} from '@cerberus-design/react'
import { styled } from 'styled-system/jsx'

export function Page({ tag }: { tag: 'h1' }) {
  const avatar = useAvatarContext()
  return (
    <styled.div className={avatar.mode}>
      {/* TODO(cerberus-v2): Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated */}
      <Text as={tag}>{avatar.name}</Text>
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
      </Menu>
    </styled.div>
  )
}

'use client'
import {
  Menu,
  MenuTrigger,
  Text,
  useAvatarContext,
} from '@cerberus-design/react'
import { cerberus } from 'styled-system/jsx'

export function Page({ tag }: { tag: 'h1' }) {
  const avatar = useAvatarContext()
  return (
    <cerberus.div data-color-mode={avatar.mode}>
      <Text as={tag}>{avatar.name}</Text>
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
      </Menu>
    </cerberus.div>
  )
}

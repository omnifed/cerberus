import {
  CerberusProps,
  Menu,
  MenuTrigger,
  useAvatarContext,
} from '@cerberus-design/react'
import type { TriggerProps } from '@cerberus-design/react'

export function Actions(props: CerberusProps) {
  const avatar = useAvatarContext()
  return (
    <Menu>
      <MenuTrigger>{avatar.name}</MenuTrigger>
    </Menu>
  )
}

export type PagerTriggerProps = TriggerProps

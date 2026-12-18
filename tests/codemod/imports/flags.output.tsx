// TODO(cerberus-v2): CerberusProps: The factory types are no longer exported. Use the cerberus() factory and infer props with ComponentProps. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#types [factory-type-removed]
// TODO(cerberus-v2): useAvatarContext was removed. Use useAvatar() with Avatar.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [avatar-context-removed]
import { CerberusProps, Menu, useAvatarContext } from '@cerberus-design/react'
// TODO(cerberus-v2): TriggerProps is now PaginationPrevTriggerWithIconProps or PaginationNextTriggerWithIconProps. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#types [pagination-trigger-props-removed]
import type { TriggerProps } from '@cerberus-design/react'

export function Actions(props: CerberusProps) {
  const avatar = useAvatarContext()
  return (
    <Menu>
      <Menu.Trigger asChild>{avatar.name}</Menu.Trigger>
    </Menu>
  )
}

export type PagerTriggerProps = TriggerProps

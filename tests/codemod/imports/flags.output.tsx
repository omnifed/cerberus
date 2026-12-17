import {
  // TODO(cerberus-v2): CerberusProps: The factory types are no longer exported. Use the cerberus() factory and infer props with ComponentProps. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#types
  CerberusProps,
  Menu,
  // TODO(cerberus-v2): MenuTrigger is Menu.Trigger with asChild in v2: write <Menu.Trigger asChild>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu
  MenuTrigger,
  // TODO(cerberus-v2): useAvatarContext was removed. Use useAvatar() with Avatar.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces
  useAvatarContext,
} from '@cerberus-design/react'

export function Actions(props: CerberusProps) {
  const avatar = useAvatarContext()
  return (
    <Menu>
      <MenuTrigger>{avatar.name}</MenuTrigger>
    </Menu>
  )
}

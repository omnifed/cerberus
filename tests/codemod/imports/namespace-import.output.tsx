import * as C from '@cerberus-design/react'

type Title = C.DialogTitleProps

export function Users() {
  return (
    <C.Dialog.Root>
      <C.Dialog.Title>Users</C.Dialog.Title>
      <C.Table.Header />
      <C.Button />
      <C.Slider.RootProvider value={slider} />
      <C.Button>Keep</C.Button>
    </C.Dialog.Root>
  )
}

export const close = C.Dialog.CloseTrigger
// TODO(cerberus-v2): useAvatarContext was removed. Use useAvatar() with Avatar.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [avatar-context-removed]
export const removed = C.useAvatarContext

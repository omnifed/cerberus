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
export const removed = C.useAvatarContext

import * as C from '@cerberus-design/react'

type Title = C.DialogHeadingProps

export function Users() {
  return (
    <C.DialogParts.Root>
      <C.DialogHeading>Users</C.DialogHeading>
      <C.Thead />
      <C.ButtonParts.Root />
      <C.Slider.Provider value={slider} />
      <C.Button>Keep</C.Button>
    </C.DialogParts.Root>
  )
}

export const close = C.DialogParts.CloseTrigger
export const removed = C.useAvatarContext

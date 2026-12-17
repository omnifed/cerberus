import * as C from '@cerberus-design/react'

export function Actions() {
  return (
    <C.Menu>
      <C.MenuTrigger asChild>
        <C.Button>Open</C.Button>
      </C.MenuTrigger>
      <C.Slot as={C.MenuTrigger} />
    </C.Menu>
  )
}

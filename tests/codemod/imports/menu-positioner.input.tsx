import { Menu, MenuContent, MenuItem, MenuPositioner } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// A positioner straight inside MenuContent: v2 would drop its items
export const Nested = () => (
  <Menu>
    <MenuContent>
      <MenuPositioner>
        <MenuItem value="a">A</MenuItem>
      </MenuPositioner>
    </MenuContent>
  </Menu>
)

// The same through a fragment and a namespace import
export const Fragmented = () => (
  <C.MenuContent>
    <>
      <C.MenuPositioner />
    </>
  </C.MenuContent>
)

// v1 already rendered two positioners here, and v2 renders the same: no flag
export const Wrapped = () => (
  <MenuPositioner>
    <MenuContent ref={null} className="menu">
      <MenuItem value="a">A</MenuItem>
    </MenuContent>
  </MenuPositioner>
)

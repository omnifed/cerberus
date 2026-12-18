import { Menu } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// A positioner straight inside MenuContent: v2 would drop its items
export const Nested = () => (
  <Menu>
    {/* TODO(cerberus-v2): MenuContent is Menu.ContentGroup in v2, which renders its own Menu.Positioner and reads a direct Menu.Positioner child as props for it, dropping that child's children. Move the positioner props onto an empty <Menu.Positioner /> and its children into Menu.ContentGroup. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-content-positioner] */}
    <Menu.ContentGroup>
      <Menu.Positioner>
        <Menu.Item value="a">A</Menu.Item>
      </Menu.Positioner>
    </Menu.ContentGroup>
  </Menu>
)

// The same through a fragment and a namespace import
export const Fragmented = () => (
  // TODO(cerberus-v2): MenuContent is Menu.ContentGroup in v2, which renders its own Menu.Positioner and reads a direct Menu.Positioner child as props for it, dropping that child's children. Move the positioner props onto an empty <Menu.Positioner /> and its children into Menu.ContentGroup. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu [menu-content-positioner]
  <C.Menu.ContentGroup>
    <>
      <C.Menu.Positioner />
    </>
  </C.Menu.ContentGroup>
)

// v1 already rendered two positioners here, and v2 renders the same: no flag
export const Wrapped = () => (
  <Menu.Positioner>
    <Menu.ContentGroup ref={null} className="menu">
      <Menu.Item value="a">A</Menu.Item>
    </Menu.ContentGroup>
  </Menu.Positioner>
)

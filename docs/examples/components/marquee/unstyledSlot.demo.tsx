import { For, Marquee } from '@cerberus-design/react'
import { items } from './data'

export function UnstyledSlotDemo() {
  return (
    <Marquee spacing="2rem">
      <Marquee.Viewport
        bgColor="page.surface.200"
        border="2px solid"
        borderColor="danger.border.initial"
        display="flex"
        overflow="hidden"
        py="sm"
        transform="skewX(-10deg)"
        unstyled
      />
      <For each={items}>
        {(item) => (
          <Marquee.Item key={item.name}>
            {item.logo} {item.name}
          </Marquee.Item>
        )}
      </For>
    </Marquee>
  )
}

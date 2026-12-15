import { For, Marquee } from '@cerberus-design/react'
import { items } from './data'

export function UnstyledDemo() {
  return (
    <Marquee spacing="2rem" unstyled>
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

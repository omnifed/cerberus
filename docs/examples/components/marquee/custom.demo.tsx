import { For, Marquee } from '@cerberus-design/react'
import { items } from './data'

export function CustomDemo() {
  return (
    <Marquee
      bgColor="page.surface.200"
      css={{
        '--marquee-edge-color': '{colors.page.surface.200}',
        _paused: {
          '--marquee-edge-color': '{colors.danger.surface.initial}',
          bgColor: 'danger.surface.initial',
        },
      }}
      edges={['both']}
      pauseOnInteraction
      py="md"
      rounded="lg"
      spacing="1rem"
    >
      <For each={items}>
        {(item) => (
          <Marquee.Item
            key={item.name}
            bgColor="page.surface.100"
            border="1px solid"
            borderColor="page.border.initial"
            px="md"
            py="xs"
            rounded="full"
            textStyle="label-md"
          >
            {item.logo} {item.name}
          </Marquee.Item>
        )}
      </For>
    </Marquee>
  )
}

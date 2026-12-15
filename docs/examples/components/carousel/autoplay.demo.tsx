'use client'

import { Pause, Play } from '@carbon/icons-react'
import { Carousel, For, IconButton } from '@cerberus-design/react'
import { Controls } from './controls'
import { ITEMS } from './items'
import { Slide } from './slide'

export function AutoplayDemo() {
  return (
    <Carousel.Root
      autoplay={{ delay: 3000 }}
      loop
      slideCount={ITEMS.length}
      spacing="1rem"
    >
      <Carousel.ItemGroup>
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Slide>{item.content}</Slide>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

      <Controls>
        <Carousel.AutoplayTrigger asChild>
          <IconButton ariaLabel="Toggle autoplay" usage="filled">
            <Carousel.AutoplayIndicator fallback={<Play />}>
              <Pause />
            </Carousel.AutoplayIndicator>
          </IconButton>
        </Carousel.AutoplayTrigger>
      </Controls>
    </Carousel.Root>
  )
}

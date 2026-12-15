'use client'

import { Carousel, cerberus, For } from '@cerberus-design/react'
import { ITEMS } from './items'
import { Slide } from './slide'

export function PauseOnHoverDemo() {
  return (
    <Carousel.Root autoplay loop slideCount={ITEMS.length} spacing="1rem">
      <Carousel.Context>
        {(carousel) => (
          <Carousel.ItemGroup
            onPointerOver={() => carousel.pause()}
            onPointerLeave={() => carousel.play()}
          >
            <For each={ITEMS}>
              {(item, idx) => (
                <Carousel.Item key={item.id} index={idx} asChild>
                  <Slide>{item.content}</Slide>
                </Carousel.Item>
              )}
            </For>
          </Carousel.ItemGroup>
        )}
      </Carousel.Context>

      <Carousel.Context>
        {(carousel) => (
          <cerberus.output mx="auto" textStyle="label-sm">
            Autoplay is {carousel.isPlaying ? 'playing' : 'paused'}
          </cerberus.output>
        )}
      </Carousel.Context>
    </Carousel.Root>
  )
}

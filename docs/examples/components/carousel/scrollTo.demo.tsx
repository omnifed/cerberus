'use client'

import { Button, Carousel, For } from '@cerberus-design/react'
import { Controls } from './controls'
import { ITEMS } from './items'
import { Slide } from './slide'

export function ScrollToDemo() {
  return (
    <Carousel.Root slideCount={ITEMS.length} spacing="1rem">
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
        <Carousel.Context>
          {(carousel) => (
            <Button
              onClick={() => carousel.scrollToIndex(3)}
              shape="rounded"
              size="sm"
              usage="outlined"
            >
              Go to Slide 4
            </Button>
          )}
        </Carousel.Context>
      </Controls>
    </Carousel.Root>
  )
}

'use client'

import { Carousel, For } from '@cerberus-design/react'
import { Controls } from './controls'
import { ITEMS } from './items'
import { Slide } from './slide'

export function SlidesPerPageDemo() {
  return (
    <Carousel.Root
      gap="md"
      slideCount={ITEMS.length}
      slidesPerPage={2}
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

      <Controls />

      <Carousel.IndicatorGroup>
        <Carousel.Context>
          {(carousel) => (
            <For each={carousel.pageSnapPoints}>
              {(_, idx) => (
                <Carousel.Indicator key={idx} index={idx} w="2rem" />
              )}
            </For>
          )}
        </Carousel.Context>
      </Carousel.IndicatorGroup>
    </Carousel.Root>
  )
}

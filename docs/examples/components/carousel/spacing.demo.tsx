'use client'

import { Carousel, For } from '@cerberus-design/react'
import { ITEMS } from './items'
import { Slide } from './slide'

export function SpacingDemo() {
  return (
    <Carousel.Root slideCount={ITEMS.length} slidesPerPage={1.5} spacing="3rem">
      <Carousel.ItemGroup>
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Slide>{item.content}</Slide>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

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

'use client'

import { Carousel, For } from '@cerberus-design/react'
import { ITEMS } from './items'
import { Slide } from './slide'

export function ThumbnailDemo() {
  return (
    <Carousel.Root defaultPage={0} slideCount={ITEMS.length} spacing="1rem">
      <Carousel.ItemGroup>
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Slide>{item.content}</Slide>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

      <Carousel.IndicatorGroup flexWrap="wrap">
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Indicator
              key={item.id}
              index={idx}
              aria-label={`Go to ${item.content}`}
              alignItems="center"
              bgColor="page.bg.100"
              border="2px solid"
              borderColor="transparent"
              color="page.text.100"
              display="inline-flex"
              h="2.5rem"
              justifyContent="center"
              rounded="sm"
              textStyle="label-sm"
              w="2.5rem"
              _current={{
                bgColor: 'page.bg.100',
                borderColor: 'action.border.focus',
              }}
            >
              {idx + 1}
            </Carousel.Indicator>
          )}
        </For>
      </Carousel.IndicatorGroup>
    </Carousel.Root>
  )
}

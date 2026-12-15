'use client'

import { ChevronDown, ChevronUp } from '@carbon/icons-react'
import { Carousel, For, IconButton } from '@cerberus-design/react'
import { ITEMS } from './items'
import { Slide } from './slide'

export function VerticalDemo() {
  return (
    <Carousel.Root
      defaultPage={0}
      flexDirection="row"
      h="16rem"
      orientation="vertical"
      slideCount={ITEMS.length}
      spacing="1rem"
    >
      <Carousel.ItemGroup flex="1" paddingBlock="0">
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Slide h="full">{item.content}</Slide>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

      <Carousel.Control flexDirection="column" mx="0" my="auto">
        <Carousel.PrevTrigger asChild>
          <IconButton ariaLabel="Previous slide" usage="outlined">
            <ChevronUp />
          </IconButton>
        </Carousel.PrevTrigger>
        <Carousel.NextTrigger asChild>
          <IconButton ariaLabel="Next slide" usage="outlined">
            <ChevronDown />
          </IconButton>
        </Carousel.NextTrigger>
      </Carousel.Control>
    </Carousel.Root>
  )
}

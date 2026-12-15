'use client'

import { Carousel, For } from '@cerberus-design/react'
import { useState } from 'react'
import { Controls } from './controls'
import { ITEMS } from './items'
import { Slide } from './slide'

export function ControlledDemo() {
  const [page, setPage] = useState(0)

  return (
    <Carousel.Root
      page={page}
      onPageChange={(details) => setPage(details.page)}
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
        <Carousel.ProgressText textStyle="label-sm" />
      </Controls>
    </Carousel.Root>
  )
}

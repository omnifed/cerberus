'use client'

import { Carousel, For } from '@cerberus-design/react'
import { Controls } from './controls'
import { Slide } from './slide'

// Panda can't extract a width that is only known at runtime, so the slides
// set it with an inline style
const SLIDES = [
  { id: 'a', width: '10rem' },
  { id: 'b', width: '18rem' },
  { id: 'c', width: '12rem' },
  { id: 'd', width: '22rem' },
  { id: 'e', width: '14rem' },
  { id: 'f', width: '16rem' },
]

export function VariableSizeDemo() {
  return (
    <Carousel.Root
      autoSize
      gap="md"
      slideCount={SLIDES.length}
      spacing="0.5rem"
    >
      <Carousel.ItemGroup>
        <For each={SLIDES}>
          {(slide, idx) => (
            <Carousel.Item
              key={slide.id}
              index={idx}
              snapAlign="center"
              asChild
            >
              <Slide flexShrink="0" style={{ width: slide.width }}>
                {slide.width}
              </Slide>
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

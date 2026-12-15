'use client'

import { Button, Carousel, For } from '@cerberus-design/react'
import { useState } from 'react'
import { Controls } from './controls'
import { Slide } from './slide'

export function DynamicDemo() {
  const [page, setPage] = useState(0)
  const [slides, setSlides] = useState([1, 2, 3])

  function addSlide() {
    setSlides((prev) => [...prev, prev.length + 1])
  }

  return (
    <Carousel.Root
      page={page}
      onPageChange={(details) => setPage(details.page)}
      slideCount={slides.length}
      spacing="1rem"
    >
      <Carousel.ItemGroup>
        <For each={slides}>
          {(slide, idx) => (
            <Carousel.Item key={slide} index={idx} asChild>
              <Slide>Slide {slide}</Slide>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

      <Controls>
        <Button onClick={addSlide} shape="rounded" size="sm" usage="outlined">
          Add slide
        </Button>
      </Controls>
    </Carousel.Root>
  )
}

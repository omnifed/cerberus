import { Carousel, CarouselItem } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'
import type { ComponentProps } from 'react'

// v1 Carousel.Root was the abstraction (v2 Carousel.El). Without
// showIndicators or a spread it renders the same as v2 Carousel.Root.
export const Indicators = () => (
  <Carousel.Root slideCount={3} showIndicators>
    <Carousel.ItemGroup>
      <CarouselItem index={0} />
    </Carousel.ItemGroup>
  </Carousel.Root>
)

export const Namespaced = () => <C.Carousel.Root slideCount={3} showIndicators />

export const Bare = () => (
  <Carousel.Root slideCount={3}>
    <Carousel.ItemGroup />
  </Carousel.Root>
)

export const parts = { root: Carousel.Root }
export type RootProps = ComponentProps<typeof Carousel.Root>

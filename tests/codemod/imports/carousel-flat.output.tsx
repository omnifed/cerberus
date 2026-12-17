import { Carousel } from '@cerberus-design/react'

// v1 CarouselRoot and CarouselParts.Root were the bare root: they ignored
// showIndicators, so it's dropped
export const Flat = () => <Carousel.Root slideCount={3} />

export const Parts = () => (
  <Carousel.Root slideCount={3}>
    <Carousel.ItemGroup />
  </Carousel.Root>
)


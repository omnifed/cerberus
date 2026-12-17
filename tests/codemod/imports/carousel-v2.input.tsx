import { Carousel } from '@cerberus-design/react'

// Already v2: Carousel.IndicatorGroup is a v2 member, so Carousel.Root is
// the bare root on purpose
export const Custom = (props: object) => (
  <Carousel.Root {...props}>
    <Carousel.ItemGroup />
    <Carousel.IndicatorGroup />
  </Carousel.Root>
)

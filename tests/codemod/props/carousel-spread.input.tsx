import { Carousel } from '@cerberus-design/react'
import type { ComponentProps } from 'react'

// A wrapper: its callers may pass showIndicators through the spread
export function BadgeCarousel(props: ComponentProps<typeof Carousel.Root>) {
  return (
    <Carousel.Root {...props}>
      <Carousel.ItemGroup />
    </Carousel.Root>
  )
}

// The children already render indicators: v1 Carousel.Root drew a second set
// too, so Carousel.El keeps what v1 rendered
export const Both = () => (
  <Carousel.Root slideCount={2} showIndicators ref={null}>
    <Carousel.ItemGroup />
    <Carousel.IndicatorGroup />
  </Carousel.Root>
)

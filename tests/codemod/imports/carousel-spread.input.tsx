import { Carousel } from '@cerberus-design/react'
import type { ComponentProps } from 'react'

// A wrapper: its callers may pass showIndicators through the spread, which
// v1 Carousel.Root (v2 Carousel.El) read
export function BadgeCarousel(props: ComponentProps<typeof Carousel.Root>) {
  return (
    <Carousel.Root {...props}>
      <Carousel.ItemGroup />
    </Carousel.Root>
  )
}

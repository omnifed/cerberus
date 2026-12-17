import { Carousel } from '@cerberus-design/react'
import type { ComponentProps } from 'react'

// A wrapper: its callers may pass showIndicators through the spread
export function BadgeCarousel(props: ComponentProps<typeof Carousel.Root>) {
  return (
    // TODO(cerberus-v2): Carousel.Root ignores showIndicators in v2, and these spread props may set it. If they can, use <Carousel.El> (v1 Carousel.Root) here. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#carousel
    <Carousel.Root {...props}>
      <Carousel.ItemGroup />
    </Carousel.Root>
  )
}

// The children already render indicators: v1 Carousel.Root drew a second set
// too, so Carousel.El keeps what v1 rendered
export const Both = () => (
  <Carousel.El slideCount={2} showIndicators ref={null}>
    <Carousel.ItemGroup />
    <Carousel.IndicatorGroup />
  </Carousel.El>
)

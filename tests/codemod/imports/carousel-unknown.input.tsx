import { Carousel } from '@cerberus-design/react'
import type { ComponentProps } from 'react'

// No v1 import, no v1- or v2-only member and no Cerberus version: flagged
export function BadgeCarousel(props: ComponentProps<typeof Carousel.Root>) {
  return (
    <Carousel.Root {...props}>
      <Carousel.ItemGroup />
    </Carousel.Root>
  )
}

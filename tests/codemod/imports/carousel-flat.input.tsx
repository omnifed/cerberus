import { CarouselParts, CarouselRoot } from '@cerberus-design/react'

// v1 CarouselRoot and CarouselParts.Root were the bare root: they ignored
// showIndicators, so it's dropped
export const Flat = () => <CarouselRoot slideCount={3} showIndicators />

export const Parts = () => (
  <CarouselParts.Root slideCount={3} showIndicators={false}>
    <CarouselParts.ItemGroup />
  </CarouselParts.Root>
)


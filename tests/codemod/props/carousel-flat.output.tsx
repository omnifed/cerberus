import { CarouselRoot } from '@cerberus-design/react'

// v2/props alone, before v2/imports renames the flat name
// TODO(cerberus-v2): Carousel.Root ignores showIndicators in v2: use <Carousel.El showIndicators>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#carousel
export const Indicators = () => <CarouselRoot slideCount={3} showIndicators />

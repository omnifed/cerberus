import { CarouselRoot } from '@cerberus-design/react'

// v2/props alone, before v2/imports renames the flat name
// TODO(cerberus-v2): CarouselRoot is the bare root in v1 and v2, so it never rendered indicators: remove showIndicators, or use <Carousel.El showIndicators> to show them. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#carousel
export const Indicators = () => <CarouselRoot slideCount={3} showIndicators />

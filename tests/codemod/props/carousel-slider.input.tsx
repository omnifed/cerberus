import { Carousel, Slider } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

export const Indicators = () => (
  <Carousel.Root slideCount={3} showIndicators>
    <Carousel.ItemGroup />
  </Carousel.Root>
)

export const Namespaced = () => <C.Carousel.Root slideCount={3} showIndicators />

// Without showIndicators, Carousel.Root is fine as the bare root
export const Bare = () => (
  <Carousel.Root slideCount={3}>
    <Carousel.ItemGroup />
  </Carousel.Root>
)

export const Store = ({ value }: { value: number[] }) => (
  <Slider.Root>
    <Slider.Control>
      <Slider.Thumbs direction="horizontal" value={value} showIndicator />
      <Slider.Thumbs usage="filled" />
    </Slider.Control>
    <Slider.Marks direction="vertical" marks={[0, 50, 100]} />
  </Slider.Root>
)

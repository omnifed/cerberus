import { Carousel, Slider } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

export const Indicators = () => (
  <Carousel.El slideCount={3} showIndicators>
    <Carousel.ItemGroup />
  </Carousel.El>
)

export const Namespaced = () => <C.Carousel.El slideCount={3} showIndicators />

// Without showIndicators, Carousel.Root is fine as the bare root
export const Bare = () => (
  <Carousel.Root slideCount={3}>
    <Carousel.ItemGroup />
  </Carousel.Root>
)

export const Store = ({ value }: { value: number[] }) => (
  <Slider.Root>
    <Slider.Control>
      <Slider.Thumbs showIndicator />
      {/* TODO(cerberus-v2): Slider.Thumbs takes no usage in v2: set usage on the Slider root. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#slider */}
      <Slider.Thumbs usage="filled" />
    </Slider.Control>
    <Slider.Marks marks={[0, 50, 100]} />
  </Slider.Root>
)

import { Slider } from '@cerberus-design/react'

export const Store = ({ value }: { value: number[] }) => (
  <Slider.Root>
    <Slider.Control>
      <Slider.Thumbs showIndicator />
      {/* TODO(cerberus-v2): Slider.Thumbs takes no usage in v2: set usage on the Slider root. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#slider [slider-thumbs-usage] */}
      <Slider.Thumbs usage="filled" />
    </Slider.Control>
    <Slider.Marks marks={[0, 50, 100]} />
  </Slider.Root>
)

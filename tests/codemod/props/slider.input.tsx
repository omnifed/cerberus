import { Slider } from '@cerberus-design/react'

export const Store = ({ value }: { value: number[] }) => (
  <Slider.Root>
    <Slider.Control>
      <Slider.Thumbs direction="horizontal" value={value} showIndicator />
      <Slider.Thumbs usage="filled" />
    </Slider.Control>
    <Slider.Marks direction="vertical" marks={[0, 50, 100]} />
  </Slider.Root>
)

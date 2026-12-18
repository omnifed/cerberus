import {
  Slider,
  SliderControl,
  SliderThumb as Thumb,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered the control in the row above its own; v2 replaces its own
export const Control = () => (
  <Slider defaultValue={[20]}>
    <SliderControl>
      <span />
    </SliderControl>
  </Slider>
)

// v1 object members, self-closing, in a fragment, with a spread
export const Members = (props: any) => (
  <Slider {...props}>
    <>
      <Slider.Marks marks={[0, 50, 100]} />
    </>
    <Slider.Label>Volume</Slider.Label>
  </Slider>
)

// A namespace import, and mixed flat and namespace use
export const Namespaced = () => (
  <C.Slider defaultValue={[20]}>
    <C.Slider.Thumb index={0} />
    <Thumb index={1} />
  </C.Slider>
)

// Near misses: the label and value text still render in the row
export const NearMiss = () => (
  <Slider defaultValue={[20]}>
    <Slider.Label>Volume</Slider.Label>
    <C.Slider.ValueText />
  </Slider>
)

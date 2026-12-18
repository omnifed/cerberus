import { Slider } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered the control in the row above its own; v2 replaces its own
export const Control = () => (
  // TODO(cerberus-v2): v1 Slider rendered its children in a row above the control. v2 Slider reads a direct Control, Track, Range, Thumb, Thumbs, Marks, MarkerGroup, Marker, MarkerIndicator, DraggingIndicator or HiddenInput child as that part, inside the control, and a Control or Track child's children replace the built-in track and thumbs. Move it out of Slider, or keep it only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#slider [slider-part-child]
  <Slider defaultValue={[20]}>
    <Slider.Control>
      <span />
    </Slider.Control>
  </Slider>
)

// v1 object members, self-closing, in a fragment, with a spread
export const Members = (props: any) => (
  // TODO(cerberus-v2): v1 Slider rendered its children in a row above the control. v2 Slider reads a direct Control, Track, Range, Thumb, Thumbs, Marks, MarkerGroup, Marker, MarkerIndicator, DraggingIndicator or HiddenInput child as that part, inside the control, and a Control or Track child's children replace the built-in track and thumbs. Move it out of Slider, or keep it only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#slider [slider-part-child]
  <Slider {...props}>
    <>
      <Slider.Marks marks={[0, 50, 100]} />
    </>
    <Slider.Label>Volume</Slider.Label>
  </Slider>
)

// A namespace import, and mixed flat and namespace use
export const Namespaced = () => (
  // TODO(cerberus-v2): v1 Slider rendered its children in a row above the control. v2 Slider reads a direct Control, Track, Range, Thumb, Thumbs, Marks, MarkerGroup, Marker, MarkerIndicator, DraggingIndicator or HiddenInput child as that part, inside the control, and a Control or Track child's children replace the built-in track and thumbs. Move it out of Slider, or keep it only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#slider [slider-part-child]
  <C.Slider defaultValue={[20]}>
    <C.Slider.Thumb index={0} />
    <Slider.Thumb index={1} />
  </C.Slider>
)

// Near misses: the label and value text still render in the row
export const NearMiss = () => (
  <Slider defaultValue={[20]}>
    <Slider.Label>Volume</Slider.Label>
    <C.Slider.ValueText />
  </Slider>
)

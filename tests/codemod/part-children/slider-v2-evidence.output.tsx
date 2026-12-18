import { Slider } from '@cerberus-design/react'

declare const slider: any

// Cerberus 2 in package.json, but a v1 import says this is v1 code
export const Provided = () => (
  <Slider.RootProvider value={slider}>
    {/* TODO(cerberus-v2): v1 Slider rendered its children in a row above the control. v2 Slider reads a direct Control, Track, Range, Thumb, Thumbs, Marks, MarkerGroup, Marker, MarkerIndicator, DraggingIndicator or HiddenInput child as that part, inside the control, and a Control or Track child's children replace the built-in track and thumbs. Move it out of Slider, or keep it only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#slider [slider-part-child] */}
    <Slider>
      <Slider.Control className="wide" />
    </Slider>
  </Slider.RootProvider>
)

import { Slider, SliderProvider } from '@cerberus-design/react'

declare const slider: any

// Cerberus 2 in package.json, but a v1 import says this is v1 code
export const Provided = () => (
  <SliderProvider value={slider}>
    <Slider>
      <Slider.Control className="wide" />
    </Slider>
  </SliderProvider>
)

import { Slider } from '@cerberus-design/react'

// On Cerberus 2 with no v1 import left, Slider.Control is a v2 patch
export const Patched = () => (
  <Slider defaultValue={[20]}>
    <Slider.Control className="wide" />
  </Slider>
)

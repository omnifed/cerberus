---
'@cerberus/panda-preset': patch
---

Center Slider markers under the thumb at every value. The `markerGroup` slot
was inset from the control by `--slider-marker-inset`, but Ark UI already
places each marker with the same thumb-size correction as the thumb, so every
marker except the middle one sat a few pixels off the thumb (up to 5px at the
ends on the `lg` size). The group now spans the whole control, and the unused
`--slider-marker-inset` variable is removed.

import { ChevronLeft, ChevronRight } from '@carbon/icons-react'
import { Carousel, IconButton } from '@cerberus-design/react'
import type { ReactNode } from 'react'

/** Previous and next triggers for the Carousel demos */
export function Controls(props: { children?: ReactNode }) {
  return (
    <Carousel.Control>
      <Carousel.PrevTrigger asChild>
        <IconButton ariaLabel="Previous slide" usage="outlined">
          <ChevronLeft />
        </IconButton>
      </Carousel.PrevTrigger>
      {props.children}
      <Carousel.NextTrigger asChild>
        <IconButton ariaLabel="Next slide" usage="outlined">
          <ChevronRight />
        </IconButton>
      </Carousel.NextTrigger>
    </Carousel.Control>
  )
}

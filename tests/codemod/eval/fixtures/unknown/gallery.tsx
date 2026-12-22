'use client'

import { Carousel } from '@cerberus-design/react'
import type { ComponentProps } from 'react'

export function Gallery(props: ComponentProps<typeof Carousel.Root>) {
  return <Carousel.Root showIndicators {...props} />
}

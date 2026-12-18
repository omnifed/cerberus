import { Carousel } from '@cerberus-design/react'
import type { ComponentProps } from 'react'

// No v1 import, no v1- or v2-only member and no Cerberus version: flagged
// TODO(cerberus-v2): v1 Carousel.Root is Carousel.El in v2, where Carousel.Root is another component. Nothing in this file or package.json says whether it's v1 code: if it is, use Carousel.El. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#carousel [v1-object-unknown]
export function BadgeCarousel(props: ComponentProps<typeof Carousel.Root>) {
  return (
    // TODO(cerberus-v2): v1 Carousel.Root is Carousel.El in v2, where Carousel.Root is another component. Nothing in this file or package.json says whether it's v1 code: if it is, use Carousel.El. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#carousel [v1-object-unknown]
    <Carousel.Root {...props}>
      <Carousel.ItemGroup />
    </Carousel.Root>
  )
}

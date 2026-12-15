import { Center } from '@/styled-system/jsx'
import { Carousel, For } from '@cerberus-design/react'
import { ITEMS } from './items'

export function UnstyledDemo() {
  return (
    <Carousel.El
      defaultPage={0}
      slideCount={ITEMS.length}
      slidesPerPage={2}
      spacing="1rem"
      showIndicators
      unstyled
    >
      <Carousel.ItemGroup>
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Center
                bgColor="page.bg.100"
                color="page.text.100"
                h="8rem"
                rounded="md"
              >
                {item.content}
              </Center>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>
    </Carousel.El>
  )
}

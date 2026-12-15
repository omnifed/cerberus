import { Center } from '@/styled-system/jsx'
import { Carousel, For } from '@cerberus-design/react'
import { ITEMS } from './items'

export function CustomDemo() {
  return (
    <Carousel.Root
      defaultPage={0}
      padding="1rem"
      slideCount={ITEMS.length}
      slidesPerPage={1.5}
      spacing="1rem"
    >
      <Carousel.ItemGroup paddingBlock="lg">
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Center
                bgColor="danger.bg.initial"
                color="danger.text.200"
                h="12rem"
                rounded="sm"
                textStyle="heading-md"
                textTransform="uppercase"
                transform="skewX(-10deg)"
              >
                {item.content}
              </Center>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

      <Carousel.IndicatorGroup color="page.border.initial">
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Indicator
              key={item.id}
              index={idx}
              rounded="none"
              transform="skewX(-10deg)"
              w="2rem"
              _current={{ bgColor: 'danger.bg.initial' }}
            />
          )}
        </For>
      </Carousel.IndicatorGroup>
    </Carousel.Root>
  )
}

import { Center } from '@/styled-system/jsx'
import { Carousel, For } from '@cerberus-design/react'
import { ITEMS } from './items'

export function UnstyledSlotDemo() {
  return (
    <Carousel.Root
      defaultPage={0}
      padding="1rem"
      slideCount={ITEMS.length}
      slidesPerPage={2}
      spacing="1rem"
    >
      <Carousel.ItemGroup>
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Item key={item.id} index={idx} asChild>
              <Center
                bgColor="page.bg.100"
                border="1px solid"
                borderColor="page.border.200"
                color="page.text.100"
                h="12rem"
                rounded="md"
              >
                {item.content}
              </Center>
            </Carousel.Item>
          )}
        </For>
      </Carousel.ItemGroup>

      <Carousel.IndicatorGroup
        display="flex"
        gap="sm"
        justifyContent="center"
        w="full"
        unstyled
      >
        <For each={ITEMS}>
          {(item, idx) => (
            <Carousel.Indicator
              key={item.id}
              index={idx}
              bgColor="page.border.initial"
              cursor="pointer"
              h="3"
              rounded="full"
              w="3"
              _current={{ bgColor: 'danger.bg.initial' }}
              unstyled
            />
          )}
        </For>
      </Carousel.IndicatorGroup>
    </Carousel.Root>
  )
}

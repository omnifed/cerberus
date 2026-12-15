'use client'

import { HStack } from '@/styled-system/jsx'
import { Button, Carousel, For, useCarousel } from '@cerberus-design/react'
import { Controls } from './controls'
import { ITEMS } from './items'
import { Slide } from './slide'

export function RootProviderDemo() {
  const carousel = useCarousel({ slideCount: ITEMS.length, spacing: '1rem' })

  return (
    <>
      <HStack gap="md" justify="space-between" w="full">
        <output>Page {carousel.page + 1}</output>
        <Button
          onClick={() => carousel.scrollToIndex(0)}
          shape="rounded"
          size="sm"
          usage="outlined"
        >
          Back to start
        </Button>
      </HStack>

      <Carousel.RootProvider value={carousel}>
        <Carousel.ItemGroup>
          <For each={ITEMS}>
            {(item, idx) => (
              <Carousel.Item key={item.id} index={idx} asChild>
                <Slide>{item.content}</Slide>
              </Carousel.Item>
            )}
          </For>
        </Carousel.ItemGroup>

        <Controls />
      </Carousel.RootProvider>
    </>
  )
}

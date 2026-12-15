import { HStack } from '@/styled-system/jsx'
import { Slider } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <HStack w="3/4">
      <Slider.Root defaultValue={[60]}>
        <HStack justify="space-between" w="full">
          <Slider.Label>Amount of Corn</Slider.Label>
          <Slider.ValueText />
        </HStack>

        <Slider.Control>
          <Slider.Track
            bgColor="page.surface.200"
            h="2"
            position="relative"
            transform="skewX(-10deg)"
            w="full"
            unstyled
          >
            <Slider.Range bgColor="danger.bg.initial" h="full" unstyled />
          </Slider.Track>
          <Slider.Thumbs />
        </Slider.Control>
      </Slider.Root>
    </HStack>
  )
}

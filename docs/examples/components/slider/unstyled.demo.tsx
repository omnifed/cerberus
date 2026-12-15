import { HStack } from '@/styled-system/jsx'
import { Slider } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <HStack w="3/4">
      <Slider defaultValue={[30]} unstyled>
        <Slider.Label>Amount of Corn</Slider.Label>
        <Slider.ValueText />
      </Slider>
    </HStack>
  )
}

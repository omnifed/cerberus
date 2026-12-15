'use client'

import { HStack } from '@/styled-system/jsx'
import { ChevronDown } from '@carbon/icons-react'
import { Collapsible } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <HStack h="full" w="3/4">
      <Collapsible.Root w="full">
        <Collapsible.Trigger asChild>
          <HStack gap="sm" userSelect="none">
            <Collapsible.Indicator _open={{ transform: 'rotate(180deg)' }}>
              <ChevronDown />
            </Collapsible.Indicator>
            Toggle
          </HStack>
        </Collapsible.Trigger>

        <Collapsible.Content
          bgColor="danger.bg.initial"
          color="danger.text.200"
          mt="sm"
          p="md"
          rounded="sm"
          transform="skewX(-10deg)"
          _open={{ animationName: 'fadeIn', animationDuration: 'slow' }}
          _closed={{ animationName: 'fadeOut', animationDuration: 'slow' }}
          unstyled
        >
          The content has no recipe styles. It fades in and out with its own
          animation.
        </Collapsible.Content>
      </Collapsible.Root>
    </HStack>
  )
}

'use client'

import { Box, HStack } from '@/styled-system/jsx'
import { ChevronDown } from '@carbon/icons-react'
import { Collapsible } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <HStack h="full" w="3/4">
      <Collapsible.Root w="full" unstyled>
        <Collapsible.Trigger asChild>
          <HStack gap="sm" userSelect="none">
            <Collapsible.Indicator _open={{ transform: 'rotate(180deg)' }}>
              <ChevronDown />
            </Collapsible.Indicator>
            Toggle
          </HStack>
        </Collapsible.Trigger>

        <Collapsible.Content>
          <Box
            border="1px solid"
            borderColor="page.border.initial"
            p="md"
            mt="sm"
            rounded="md"
            w="full"
          >
            The content opens and closes with no animation.
          </Box>
        </Collapsible.Content>
      </Collapsible.Root>
    </HStack>
  )
}

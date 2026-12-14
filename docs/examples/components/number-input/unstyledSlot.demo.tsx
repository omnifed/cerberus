'use client'

import { Box } from '@/styled-system/jsx'
import { NumberInput } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <NumberInput defaultValue="3">
        <NumberInput.IncrementTrigger
          bgColor="action.bg.initial"
          color="action.text.initial"
          cursor="pointer"
          paddingInline="sm"
          _hover={{ bgColor: 'action.bg.hover' }}
          unstyled
        />
        <NumberInput.DecrementTrigger
          bgColor="danger.bg.initial"
          color="danger.text.inverse"
          cursor="pointer"
          paddingInline="sm"
          _hover={{ bgColor: 'danger.bg.hover' }}
          unstyled
        />
      </NumberInput>
    </Box>
  )
}

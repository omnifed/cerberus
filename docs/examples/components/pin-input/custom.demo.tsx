'use client'

import { HStack } from '@/styled-system/jsx'
import { PinInput } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <HStack>
      <PinInput.Root count={4} w="full">
        <PinInput.Control gap="md">
          {Array.from({ length: 4 }, (_, index) => (
            <PinInput.Input
              key={index}
              index={index}
              border="2px solid"
              borderColor="page.border.200"
              fontSize="lg"
              h="24"
              rounded="md"
              textAlign="center"
              w="24"
              _focus={{
                borderColor: 'danger.border.initial',
                outline: 'none',
              }}
            />
          ))}
        </PinInput.Control>
        <PinInput.HiddenInput />
      </PinInput.Root>
    </HStack>
  )
}

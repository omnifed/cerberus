'use client'

import { HStack } from '@/styled-system/jsx'
import { Clipboard, IconButton, cerberus } from '@cerberus-design/react'

export function BasicDemo() {
  return (
    <Clipboard.Root value="Hello, World!">
      <Clipboard.Control asChild>
        <HStack gap="md" w="full">
          <Clipboard.Label asChild>
            <cerberus.small textStyle="label-sm">Hello, World!</cerberus.small>
          </Clipboard.Label>

          <Clipboard.TriggerWithTooltip asChild>
            <IconButton clipboard shape="square" size="sm" rounded="xs">
              <Clipboard.CopyIndicator />
            </IconButton>
          </Clipboard.TriggerWithTooltip>
        </HStack>
      </Clipboard.Control>
    </Clipboard.Root>
  )
}

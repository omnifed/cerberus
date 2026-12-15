'use client'

import { Box } from '@/styled-system/jsx'
import { Clipboard } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <Box w="1/2">
      <Clipboard.Root value="https://cerberus.digitalu.design">
        <Clipboard.Label
          color="page.text.200"
          textStyle="label-sm"
          textTransform="uppercase"
        >
          Docs link
        </Clipboard.Label>

        <Clipboard.Control
          alignItems="center"
          bgColor="page.surface.200"
          display="flex"
          gap="sm"
          marginBlockStart="xs"
          paddingBlock="sm"
          paddingInline="md"
          rounded="sm"
          transform="skewX(-10deg)"
        >
          <Clipboard.ValueText
            color="page.text.initial"
            flex="1"
            textStyle="body-sm"
          />
          <Clipboard.Trigger
            color="page.text.initial"
            cursor="pointer"
            css={{
              '&[data-copied]': { color: 'success.text.initial' },
            }}
          >
            <Clipboard.CopyIndicator />
          </Clipboard.Trigger>
        </Clipboard.Control>
      </Clipboard.Root>
    </Box>
  )
}

'use client'

import { Box } from '@/styled-system/jsx'
import { Checkbox } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Checkbox ids={{ control: 'unstyled-slot' }} defaultChecked>
        <Checkbox.Control
          alignItems="center"
          bgColor="page.surface.initial"
          border="2px solid"
          borderColor="danger.border.initial"
          color="danger.text.200"
          display="inline-flex"
          h="6"
          justifyContent="center"
          rounded="full"
          w="6"
          _checked={{ bgColor: 'danger.bg.initial' }}
          unstyled
        />
        <Checkbox.Label
          color="danger.text.initial"
          textStyle="heading-xs"
          textTransform="uppercase"
          unstyled
        />
        Cerberus Forever
      </Checkbox>
    </Box>
  )
}

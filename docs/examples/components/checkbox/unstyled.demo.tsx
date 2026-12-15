'use client'

import { Box } from '@/styled-system/jsx'
import { Checkbox } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <Checkbox ids={{ control: 'unstyled' }} defaultChecked unstyled>
        <Checkbox.Control h="5" w="5" />
        This checkbox has no recipe styles
      </Checkbox>
    </Box>
  )
}

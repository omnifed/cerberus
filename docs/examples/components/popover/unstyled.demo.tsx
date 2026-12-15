'use client'

import { Box } from '@/styled-system/jsx'
import { Button, Popover } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Popover trigger={<Button>Trigger</Button>} unstyled>
      <Box p="md">Everything is content...</Box>
    </Popover>
  )
}

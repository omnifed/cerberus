import { Box } from '@/styled-system/jsx'
import { NumberInput } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <NumberInput defaultValue="3" unstyled />
    </Box>
  )
}

import { HStack } from '@/styled-system/jsx'
import { CircularProgress } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <HStack gap="md">
      <CircularProgress defaultValue={60} label="Uploading" unstyled />
    </HStack>
  )
}

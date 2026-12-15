'use client'

import { HStack } from '@/styled-system/jsx'
import { FileUpload } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <HStack justify="center" w="full">
      <FileUpload
        accept="image/*"
        heading="Upload Files"
        name="unstyled-example"
        unstyled
      />
    </HStack>
  )
}

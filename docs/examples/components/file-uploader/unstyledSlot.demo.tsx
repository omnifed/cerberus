'use client'

import { HStack } from '@/styled-system/jsx'
import { FileUpload } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <HStack justify="center" w="full">
      <FileUpload
        accept="image/*"
        heading="Upload Files"
        name="unstyled-slot-example"
      >
        <FileUpload.Dropzone
          alignItems="center"
          bgColor="page.surface.200"
          borderInlineStart="4px solid"
          borderColor="danger.border.initial"
          cursor="pointer"
          display="flex"
          flexDirection="column"
          gap="sm"
          p="lg"
          rounded="sm"
          w="full"
          _hover={{ bgColor: 'page.surface.300' }}
          unstyled
        />
        <FileUpload.Heading
          color="danger.text.initial"
          textStyle="heading-xs"
          textTransform="uppercase"
          unstyled
        />
      </FileUpload>
    </HStack>
  )
}

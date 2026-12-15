'use client'

import { HStack } from '@/styled-system/jsx'
import { FileUpload } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <HStack justify="center" w="full">
      <FileUpload accept="image/*" heading="Upload Files" name="custom-example">
        <FileUpload.Dropzone
          bgColor="page.surface.200"
          borderColor="secondaryAction.border.initial"
          borderStyle="solid"
          minH="auto"
          rounded="xl"
          transform="skewX(-10deg)"
          _hover={{
            bgColor: 'secondaryAction.ghost.hover',
            borderColor: 'secondaryAction.border.100',
          }}
          _isOver={{
            bgColor: 'secondaryAction.ghost.active',
            borderStyle: 'dashed',
          }}
        />
        <FileUpload.Heading
          color="secondaryAction.text.initial"
          textTransform="uppercase"
        />
      </FileUpload>
    </HStack>
  )
}

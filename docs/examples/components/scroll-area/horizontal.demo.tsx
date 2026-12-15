import { ScrollArea } from '@cerberus-design/react'
import { HStack, Stack, styled } from 'styled-system/jsx'
import { RELEASES } from './data'

export function HorizontalDemo() {
  return (
    <ScrollArea maxW="32rem" w="full">
      <HStack gap="md" pb="md">
        {RELEASES.map((release) => (
          <Stack
            key={release.version}
            bgColor="page.surface.100"
            border="1px solid"
            borderColor="page.border.initial"
            flexShrink="0"
            gap="1"
            p="md"
            rounded="md"
            w="12rem"
          >
            <styled.strong textStyle="label-md">
              v{release.version}
            </styled.strong>
            <styled.p color="page.text.100" textStyle="body-sm">
              {release.note}
            </styled.p>
          </Stack>
        ))}
      </HStack>
    </ScrollArea>
  )
}

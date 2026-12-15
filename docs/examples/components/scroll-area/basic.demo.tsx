import { ScrollArea } from '@cerberus-design/react'
import { Stack, styled } from 'styled-system/jsx'
import { RELEASES } from './data'

export function BasicDemo() {
  return (
    <ScrollArea
      border="1px solid"
      borderColor="page.border.initial"
      h="15rem"
      rounded="md"
      w="20rem"
    >
      <Stack gap="0">
        {RELEASES.map((release) => (
          <Stack
            key={release.version}
            borderBottom="1px solid"
            borderColor="page.border.initial"
            gap="1"
            px="md"
            py="sm"
          >
            <styled.strong textStyle="label-md">
              v{release.version}
            </styled.strong>
            <styled.p color="page.text.100" textStyle="body-sm">
              {release.note}
            </styled.p>
          </Stack>
        ))}
      </Stack>
    </ScrollArea>
  )
}

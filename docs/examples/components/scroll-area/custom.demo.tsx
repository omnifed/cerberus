'use client'

import { ScrollArea } from '@cerberus-design/react'
import { Stack, styled } from 'styled-system/jsx'
import { RELEASES } from './data'

export function CustomDemo() {
  return (
    <ScrollArea h="15rem" w="20rem">
      {/* Patches both bars and both thumbs */}
      <ScrollArea.Thumb bgColor="action.bg.initial/60" />
      <ScrollArea.Viewport aria-label="Release notes" />
      <Stack gap="sm" pr="md">
        {RELEASES.map((release) => (
          <styled.p key={release.version} textStyle="body-sm">
            <styled.strong>v{release.version}</styled.strong> {release.note}
          </styled.p>
        ))}
      </Stack>
    </ScrollArea>
  )
}

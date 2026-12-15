'use client'

import { cerberus, For, ScrollArea } from '@cerberus-design/react'
import { RELEASES } from './data'

export function CustomDemo() {
  return (
    <ScrollArea h="15rem" w="20rem">
      {/* Patches both thumbs */}
      <ScrollArea.Thumb bgColor="action.bg.initial/60" />
      <ScrollArea.Viewport aria-label="Release notes" />
      <For each={RELEASES}>
        {(release) => (
          <cerberus.p key={release.version} pb="sm" pr="md" textStyle="body-sm">
            <cerberus.strong>v{release.version}</cerberus.strong> {release.note}
          </cerberus.p>
        )}
      </For>
    </ScrollArea>
  )
}

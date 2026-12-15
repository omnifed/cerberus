'use client'

import { cerberus, For, ScrollArea } from '@cerberus-design/react'
import { RELEASES } from './data'

export function UnstyledSlotDemo() {
  return (
    <ScrollArea h="15rem" w="20rem">
      {/* Only the thumbs lose the recipe: small brand-colored thumbs */}
      <ScrollArea.Thumb bgColor="action.bg.initial" h="1" unstyled w="1" />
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

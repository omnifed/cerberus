import { cerberus, For, ScrollArea } from '@cerberus-design/react'
import { RELEASES } from './data'

export function UnstyledDemo() {
  return (
    <ScrollArea h="15rem" unstyled w="20rem">
      <For each={RELEASES}>
        {(release) => (
          <cerberus.p key={release.version} pb="sm" textStyle="body-sm">
            <cerberus.strong>v{release.version}</cerberus.strong> {release.note}
          </cerberus.p>
        )}
      </For>
    </ScrollArea>
  )
}

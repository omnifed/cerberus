import { cerberus, For, ScrollArea } from '@cerberus-design/react'
import { RELEASES } from './data'

export function HorizontalDemo() {
  return (
    <ScrollArea maxW="32rem" w="full">
      <cerberus.div display="flex" gap="md" pb="md">
        <For each={RELEASES}>
          {(release) => (
            <cerberus.div
              key={release.version}
              bgColor="page.surface.100"
              border="1px solid"
              borderColor="page.border.initial"
              flexShrink="0"
              p="md"
              rounded="md"
              w="12rem"
            >
              <cerberus.strong display="block" textStyle="label-md">
                v{release.version}
              </cerberus.strong>
              <cerberus.p color="page.text.100" textStyle="body-sm">
                {release.note}
              </cerberus.p>
            </cerberus.div>
          )}
        </For>
      </cerberus.div>
    </ScrollArea>
  )
}

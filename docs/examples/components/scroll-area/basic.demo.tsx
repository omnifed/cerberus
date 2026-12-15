import { cerberus, For, ScrollArea } from '@cerberus-design/react'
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
      <For each={RELEASES}>
        {(release) => (
          <cerberus.div
            key={release.version}
            borderBottom="1px solid"
            borderColor="page.border.initial"
            px="md"
            py="sm"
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
    </ScrollArea>
  )
}

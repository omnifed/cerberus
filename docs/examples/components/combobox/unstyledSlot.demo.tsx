'use client'

import { Box } from '@/styled-system/jsx'
import { Combobox, For, useStatefulCollection } from '@cerberus-design/react'
import { items } from './items'

export function UnstyledSlotDemo() {
  const { collection, handleInputChange } = useStatefulCollection(items)

  return (
    <Box w="1/2">
      <Combobox
        collection={collection}
        label="Cerberus Forever"
        onInputValueChange={handleInputChange}
        placeholder="Choose option"
      >
        <Combobox.Label
          color="danger.text.initial"
          textStyle="heading-xs"
          textTransform="uppercase"
          unstyled
        />
        <Combobox.Content
          css={{ '--combobox-item-height': '{sizes.10}' }}
          bgColor="page.surface.200"
          borderInlineStart="4px solid"
          borderColor="danger.border.initial"
          display="flex"
          flexDirection="column"
          maxH="15.5rem"
          overflowY="auto"
          p="sm"
          shadow="lg"
          unstyled
        />

        <For each={collection.items}>
          {(item) => (
            <Combobox.ItemWithIndicator key={item.value} item={item}>
              <Combobox.ItemText>{item.label}</Combobox.ItemText>
            </Combobox.ItemWithIndicator>
          )}
        </For>
      </Combobox>
    </Box>
  )
}

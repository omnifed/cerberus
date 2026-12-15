'use client'

import { Box } from '@/styled-system/jsx'
import { Combobox, For, useStatefulCollection } from '@cerberus-design/react'
import { items } from './items'

export function UnstyledDemo() {
  const { collection, handleInputChange } = useStatefulCollection(items)

  return (
    <Box w="1/2">
      <Combobox
        collection={collection}
        label="Select Relative"
        onInputValueChange={handleInputChange}
        placeholder="Choose option"
        unstyled
      >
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

'use client'

import { Box } from '@/styled-system/jsx'
import {
  createSelectCollection,
  Field,
  For,
  Option,
  Select,
} from '@cerberus-design/react'

const collection = createSelectCollection([
  { label: 'Hades', value: 'hades' },
  { label: 'Persephone', value: 'persephone' },
  { label: 'Zeus', value: 'zeus', disabled: true },
  { label: 'Poseidon', value: 'poseidon' },
  { label: 'Hera', value: 'hera' },
])

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Field label="Select Relative">
        <Select collection={collection} placeholder="Choose option">
          <Select.Trigger
            alignItems="center"
            bgColor="page.surface.200"
            color="page.text.initial"
            cursor="pointer"
            display="flex"
            gap="sm"
            h="10"
            justifyContent="space-between"
            paddingInline="md"
            transform="skewX(-10deg)"
            w="full"
            _hover={{ bgColor: 'page.surface.300' }}
            _open={{ bgColor: 'danger.surface.initial' }}
            unstyled
          />
          <Select.Content
            bgColor="page.surface.100"
            boxShadow="md"
            paddingBlock="xs"
            unstyled
          >
            <For each={collection.items}>
              {(item) => <Option key={item.value} item={item} />}
            </For>
          </Select.Content>
        </Select>
      </Field>
    </Box>
  )
}

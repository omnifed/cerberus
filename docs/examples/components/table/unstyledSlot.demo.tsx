import { Box } from '@/styled-system/jsx'
import { For, Table } from '@cerberus-design/react'
import { items } from './items'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Table.Root transform="skewX(-10deg)">
        <Table.Table>
          <Table.Caption>Unstyled slots example</Table.Caption>
          <Table.Header>
            <Table.Row>
              <For each={['Product', 'Category', 'Price']}>
                {(col) => (
                  <Table.HeaderCol
                    key={col}
                    bgColor="danger.surface.initial"
                    color="danger.text.initial"
                    paddingBlock="sm"
                    paddingInline="md"
                    textAlign="start"
                    textStyle="label-sm"
                    textTransform="uppercase"
                    unstyled
                  >
                    {col}
                  </Table.HeaderCol>
                )}
              </For>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <For each={items}>
              {(item) => (
                <Table.Row
                  key={item.id}
                  _even={{ bgColor: 'page.surface.200' }}
                  unstyled
                >
                  <Table.Cell>{item.name}</Table.Cell>
                  <Table.Cell>{item.category}</Table.Cell>
                  <Table.Cell>{item.price}</Table.Cell>
                </Table.Row>
              )}
            </For>
          </Table.Body>
        </Table.Table>
      </Table.Root>
    </Box>
  )
}

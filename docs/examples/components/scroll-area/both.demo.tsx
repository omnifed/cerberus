'use client'

import { For, ScrollArea, Table } from '@cerberus-design/react'
import { MONTHS, REGIONS } from './data'

export function BothAxesDemo() {
  return (
    <ScrollArea
      border="1px solid"
      borderColor="page.border.200"
      h="16rem"
      maxW="32rem"
      rounded="md"
      w="full"
    >
      <Table
        caption="Monthly sales by region, in thousands"
        border="none"
        sticky
      >
        {/* Wider than the area, so it scrolls on both axes */}
        <Table.Table minW="60rem" />
        <Table.Header>
          <Table.Row>
            <Table.HeaderCol left="0" pos="sticky" zIndex="decorator">
              Region
            </Table.HeaderCol>
            <For each={MONTHS}>
              {(month) => (
                <Table.HeaderCol key={month} textAlign="right">
                  {month}
                </Table.HeaderCol>
              )}
            </For>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <For each={REGIONS}>
            {(region) => (
              <Table.Row key={region.name}>
                <Table.HeaderCol
                  bgColor="page.bg.initial"
                  left="0"
                  pos="sticky"
                  scope="row"
                >
                  {region.name}
                </Table.HeaderCol>
                <For each={region.values}>
                  {(value, i) => (
                    <Table.Cell key={MONTHS[i]} textAlign="right">
                      {value}k
                    </Table.Cell>
                  )}
                </For>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table>
    </ScrollArea>
  )
}

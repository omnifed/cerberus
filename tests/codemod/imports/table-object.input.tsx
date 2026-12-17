import type { ComponentProps } from 'react'
import {
  Table,
  TableEl,
  TableParts,
  TableRoot,
  Thead,
} from '@cerberus-design/react'

// v1 Table.Root was the whole table: v2 <Table>
export const Sticky = () => (
  <Table.Root caption="Users" sticky>
    <Table.Header />
  </Table.Root>
)

export const Spread = (props: ComponentProps<typeof Table.Root>) => (
  <Table.Root {...props} />
)

// v1 rendered a second caption; <Table> reads this one as its caption part
export const CaptionChild = () => (
  <Table.Root caption="Users">
    <Table.Caption>More</Table.Caption>
  </Table.Root>
)

// Flat TableRoot and TableParts.Root were the wrapping div in v1 too
export const Flat = () => (
  <TableRoot>
    <TableEl>
      <Thead />
    </TableEl>
  </TableRoot>
)

export const Parts = () => (
  <TableParts.Root>
    <TableParts.Table />
  </TableParts.Root>
)

// Its children are elsewhere: flagged
export const parts = { table: Table.Root }

import type { ComponentProps } from 'react'
import { Table } from '@cerberus-design/react'

// v1 Table.Root was the whole table: v2 <Table>
export const Sticky = () => (
  <Table caption="Users" sticky>
    <Table.Header />
  </Table>
)

export const Spread = (props: ComponentProps<typeof Table>) => (
  <Table {...props} />
)

// v1 rendered a second caption; <Table> reads this one as its caption part
export const CaptionChild = () => (
  // TODO(cerberus-v2): v1 Table.Root rendered this child inside its table. <Table> reads a direct Table.Caption or Table.Table child as that part instead: move the caption to the caption prop, or use Table.Root with Table.Table inside. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#table [table-root-part-child]
  <Table.Root caption="Users">
    <Table.Caption>More</Table.Caption>
  </Table.Root>
)

// Flat TableRoot and TableParts.Root were the wrapping div in v1 too
export const Flat = () => (
  <Table.Root>
    <Table.Table>
      <Table.Header />
    </Table.Table>
  </Table.Root>
)

export const Parts = () => (
  <Table.Root>
    <Table.Table />
  </Table.Root>
)

// Its children are elsewhere: flagged
// TODO(cerberus-v2): v1 Table.Root was the whole table; v2 Table.Root is only the wrapping div. Use Table here, and check its children: a direct Table.Caption or Table.Table child replaces that part. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#table [table-root-value]
export const parts = { table: Table.Root }

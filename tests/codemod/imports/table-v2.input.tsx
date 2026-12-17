import { Table } from '@cerberus-design/react'

// Already v2: <Table> and Table.Table are v2, so Table.Root is the div
export const Whole = () => <Table caption="Users" />

export const Custom = () => (
  <Table.Root>
    <Table.Table />
  </Table.Root>
)

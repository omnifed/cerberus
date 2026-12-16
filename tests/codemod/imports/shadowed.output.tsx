import { Table, Tr } from '@cerberus-design/react'

export function Head() {
  return <Table.Header />
}

export function Row({ Table }: { Table: unknown }) {
  return <Tr data-table={Table} />
}

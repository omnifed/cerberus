import { Thead, Tr } from '@cerberus-design/react'

export function Head() {
  return <Thead />
}

export function Row({ Table }: { Table: unknown }) {
  return <Tr data-table={Table} />
}

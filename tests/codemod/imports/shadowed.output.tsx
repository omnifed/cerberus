// TODO(cerberus-v2): Tr is Table.Row in v2, but Table is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [namespace-clash]
import { Table, Tr } from '@cerberus-design/react'

export function Head() {
  return <Table.Header />
}

export function Row({ Table }: { Table: unknown }) {
  return <Tr data-table={Table} />
}

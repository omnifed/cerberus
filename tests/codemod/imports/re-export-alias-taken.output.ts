import { Table } from './local-table'
import { CerberusTable } from './legacy-table'

// Table and CerberusTable are both taken: Thead is flagged, Button kept
// TODO(cerberus-v2): Thead is Table.Header in v2, but Table and CerberusTable are already names in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [namespace-clash]
export { Thead, Button } from '@cerberus-design/react'
export const local = [Table, CerberusTable]
// TODO(cerberus-v2): TablePartsValue was removed with TableParts. Use typeof Table. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#types [parts-value-type-removed]
export type { TablePartsValue } from '@cerberus-design/react'

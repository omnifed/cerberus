import { Table } from './local-table'
import { CerberusTable } from './legacy-table'

// Table and CerberusTable are both taken: Thead is flagged, Button kept
export { Thead, Button } from '@cerberus-design/react'
export const local = [Table, CerberusTable]
export type { TablePartsValue } from '@cerberus-design/react'

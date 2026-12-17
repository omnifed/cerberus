import { Table } from '@cerberus-design/react'
import * as Other from './other'

interface Shape {
  Thead: string
}
class Holder {
  Thead = 1
}
type Qualified = Other.Thead
const keys = { Thead: 1 }
const member = keys.Thead

export function walk(rows: number[]) {
  Tr: for (const row of rows) {
    if (row) continue Tr
    break Tr
  }
  return <Table.Header />
}

export const all = [Holder, member]
export type All = Shape | Qualified

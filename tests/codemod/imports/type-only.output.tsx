// The table parts
import { Table } from '@cerberus-design/react'
import type { Dialog } from '@cerberus-design/react'
import { DialogTrigger } from '@cerberus-design/react'

export type Body = typeof Table.Body
export const parts = [Table.Header, Table.Body, DialogTrigger]
export type D = typeof Dialog

// The table parts
import { Table } from '@cerberus-design/react'
import type { Dialog } from '@cerberus-design/react'
// TODO(cerberus-v2): DialogTrigger is Dialog.Trigger in v2, but Dialog is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [namespace-clash]
import { DialogTrigger } from '@cerberus-design/react'

export type Body = typeof Table.Body
export const parts = [Table.Header, Table.Body, DialogTrigger]
export type D = typeof Dialog

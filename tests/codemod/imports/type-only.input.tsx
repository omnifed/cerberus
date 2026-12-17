// The table parts
import { Tbody } from '@cerberus-design/react/table'
import { type Table, Thead } from '@cerberus-design/react'
import type { Dialog } from '@cerberus-design/react'
import { DialogTrigger } from '@cerberus-design/react'

export type Body = typeof Table.Body
export const parts = [Thead, Tbody, DialogTrigger]
export type D = typeof Dialog

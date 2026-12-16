import { Thead, Tbody, DialogHeadingProps } from '@cerberus-design/react'
import { Table } from './my-table'

type DialogTitleProps = { title: string }

export function Users() {
  return (
    <Table>
      <Thead />
      <Tbody />
    </Table>
  )
}

export type Props = DialogHeadingProps & DialogTitleProps
